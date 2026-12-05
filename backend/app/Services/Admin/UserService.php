<?php

namespace App\Services\Admin;

use App\Models\User;
use App\Support\UserAccountStatus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class UserService
{
    public function revokeAuthSessions(User $user): void
    {
        DB::table('sessions')->where('user_id', $user->id)->delete();
        $user->tokens()->delete();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): User
    {
        return DB::transaction(function () use ($data) {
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
            }

            return $user->load('roles');
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(User $target, User $actor, array $data): User
    {
        $this->assertCanManageUser($actor, $target);
        $this->assertSuperAdminRoleChangeSafe($target, $data['role']);

        return DB::transaction(function () use ($target, $data) {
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

            return $target->load('roles');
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

    public function restore(int $userId): User
    {
        $user = User::query()->onlyTrashed()->findOrFail($userId);
        $user->restore();

        return $user->load('roles');
    }

    public function forceDelete(int $userId): void
    {
        $user = User::query()->onlyTrashed()->findOrFail($userId);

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
