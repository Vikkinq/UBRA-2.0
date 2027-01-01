<?php

namespace App\Services\Admin;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Carbon;
use App\Support\UserAccountStatus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class UserService
{
    public function __construct(
        private readonly SubscriptionService $subscriptions,
        private readonly PaymentService $payments,
    ) {}

    public function revokeAuthSessions(User $user): void
    {
        DB::table('sessions')->where('user_id', $user->id)->delete();
        $user->tokens()->delete();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $changedBy = null): User
    {
        return DB::transaction(function () use ($data, $changedBy) {
            $user = User::query()->create([
                'name' => $data['name'],
                'email' => $data['email'],
                'username' => $data['username'] ?? null,
                'contact' => $data['contact'] ?? null,
                'password' => Hash::make($data['password']),
                'status' => $data['status'] ?? UserAccountStatus::Active,
            ]);

            $user->syncRoles([$data['role']]);

            if ($data['role'] === 'user') {
                $user->careerProfile()->create([]);

                $plan = Plan::query()->findOrFail($data['plan_id']);

                $subscription = $this->subscriptions->subscribe(
                    $user,
                    $plan,
                    (string) $data['billing_cycle'],
                    $changedBy,
                    Carbon::parse($data['period_starts']),
                );

                $this->recordInitialPayment($subscription, $data, $changedBy);
            }

            return $user->load(['roles', 'currentSubscription.plan']);
        });
    }

    /**
     * Pay the initial invoice in full when "Record payment now" was filled on Create User.
     *
     * @param  array<string, mixed>  $data
     */
    private function recordInitialPayment(Subscription $subscription, array $data, ?User $recordedBy): void
    {
        if (empty($data['record_payment'])) {
            return;
        }

        $invoice = $subscription->invoices()
            ->where('type', InvoiceType::Initial)
            ->whereIn('status', [InvoiceStatus::Pending, InvoiceStatus::Partial, InvoiceStatus::Overdue])
            ->first();

        if ($invoice === null) {
            return;
        }

        $this->payments->record($invoice, [
            'method' => $data['payment_method'],
            'transaction_no' => $data['payment_transaction_no'] ?? null,
            'paid_at' => $data['payment_paid_at'] ?? null,
            'notes' => $data['payment_notes'] ?? null,
        ], $recordedBy);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(User $target, User $actor, array $data): User
    {
        $this->assertCanManageUser($actor, $target);
        $this->assertSuperAdminRoleChangeSafe($target, $data['role']);
        $wasSubscriptionUser = $target->hasRole('user');

        return DB::transaction(function () use ($target, $actor, $data, $wasSubscriptionUser) {
            $target->name = $data['name'];
            $target->email = $data['email'];
            $target->username = $data['username'] ?? null;
            $target->contact = $data['contact'] ?? null;
            $target->status = $data['status'];

            if (! empty($data['password'])) {
                $target->password = Hash::make($data['password']);
            }

            $target->save();

            $target->syncRoles([$data['role']]);

            if ($data['role'] === 'user' && ! $target->careerProfile()->exists()) {
                $target->careerProfile()->create([]);
            }

            if (
                $target->status === UserAccountStatus::Suspended
                && $target->wasChanged('status')
            ) {
                $this->revokeAuthSessions($target);
            }

            $hasSubscriptionUpdate = array_key_exists('plan_id', $data)
                && array_key_exists('billing_cycle', $data)
                && array_key_exists('period_starts', $data)
                && array_key_exists('subscription_baseline', $data);

            if ($data['role'] === 'user' && ! $wasSubscriptionUser && ! $hasSubscriptionUpdate) {
                throw ValidationException::withMessages([
                    'subscription' => ['Select a plan and billing period before changing this account to a customer.'],
                ]);
            }

            if ($data['role'] === 'user' && $hasSubscriptionUpdate) {
                $plan = Plan::query()->findOrFail($data['plan_id']);

                $this->subscriptions->syncActiveSubscription(
                    $target,
                    $plan,
                    (string) $data['billing_cycle'],
                    Carbon::parse($data['period_starts']),
                    $actor,
                    $data['subscription_baseline'],
                );
            }

            return $target->load(['roles', 'currentSubscription.plan']);
        });
    }

    public function updateStatus(User $target, User $actor, string $status): User
    {
        $this->assertCanManageUser($actor, $target);

        if (! in_array($status, UserAccountStatus::values(), true)) {
            throw ValidationException::withMessages([
                'status' => ['Invalid status.'],
            ]);
        }

        $target->status = $status;
        $target->save();

        if ($status === UserAccountStatus::Suspended) {
            $this->revokeAuthSessions($target);
        }

        return $target->load('roles');
    }

    public function softDelete(User $target, User $actor): void
    {
        $this->assertCanManageUser($actor, $target);
        $this->assertNotLastSuperAdmin($target);

        DB::transaction(function () use ($target) {
            $this->revokeAuthSessions($target);
            $target->delete();
        });
    }

    public function restore(User $user): User
    {
        if (! $user->trashed()) {
            abort(404);
        }

        $user->restore();

        return $user->load('roles');
    }

    public function forceDelete(User $user): void
    {
        if (! $user->trashed()) {
            abort(404);
        }

        $this->assertNotLastSuperAdmin($user);

        $documentPaths = $user->documents()->pluck('file_path')->filter()->all();
        $careerProfile = $user->careerProfile;
        $photoPath = $careerProfile?->photo_path;
        $careerProfileId = $careerProfile?->id;
        $avatarPath = $user->avatar_path;

        DB::transaction(function () use ($user) {
            $this->revokeAuthSessions($user);
            $user->forceDelete();
        });

        $disk = Storage::disk('public');

        foreach ($documentPaths as $path) {
            if (is_string($path) && $path !== '') {
                $disk->delete($path);
            }
        }

        if ($photoPath) {
            $disk->delete($photoPath);
        }

        if ($careerProfileId) {
            $disk->deleteDirectory('career-photos/'.$careerProfileId);
        }

        if ($avatarPath) {
            $disk->delete($avatarPath);
        }
    }

    public function assertCanManageUser(User $actor, User $target): void
    {
        if ($actor->id === $target->id) {
            throw ValidationException::withMessages([
                'user' => ['You cannot perform this action on your own account.'],
            ]);
        }

        if ($target->hasRole('super_admin') && ! $actor->hasRole('super_admin')) {
            throw ValidationException::withMessages([
                'user' => ['Only a super admin can manage another super admin.'],
            ]);
        }
    }

    public function assertNotLastSuperAdmin(User $target): void
    {
        if (! $target->hasRole('super_admin')) {
            return;
        }

        $remaining = User::query()
            ->withTrashed()
            ->role('super_admin')
            ->where('id', '!=', $target->id)
            ->count();

        if ($remaining === 0) {
            throw ValidationException::withMessages([
                'user' => ['Cannot remove the last super admin account.'],
            ]);
        }
    }

    private function assertSuperAdminRoleChangeSafe(User $target, string $newRole): void
    {
        if ($target->hasRole('super_admin') && $newRole !== 'super_admin') {
            $this->assertNotLastSuperAdmin($target);
        }
    }
}
