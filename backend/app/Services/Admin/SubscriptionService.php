<?php

namespace App\Services\Admin;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\SubscriptionStatus;
use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\SubscriptionPlanChange;
use App\Models\User;
use App\Services\ReferenceCodeService;
use App\Support\BillingCycle;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SubscriptionService
{
    public function __construct(
        private readonly ReferenceCodeService $referenceCodes,
        private readonly InvoiceService $invoices,
        private readonly SubscriptionPeriodService $periods,
        private readonly ProrationService $proration,
    ) {}

    public function subscribe(
        User $user,
        Plan $plan,
        string $billingCycle,
        ?User $changedBy = null,
        ?CarbonInterface $periodStarts = null,
        bool $requestedStart = false,
    ): Subscription {
        $cycle = $this->parseBillingCycle($billingCycle);

        if (! $plan->is_active) {
            throw ValidationException::withMessages([
                'plan_id' => ['This plan is not active.'],
            ]);
        }

        $hasBlocking = Subscription::query()
            ->where('user_id', $user->id)
            ->whereIn('status', [
                SubscriptionStatus::Pending,
                SubscriptionStatus::Active,
                SubscriptionStatus::Suspended,
            ])
            ->exists();

        if ($hasBlocking) {
            throw ValidationException::withMessages([
                'subscription' => ['This user already has an active subscription.'],
            ]);
        }

        $starts = Carbon::parse($periodStarts ?? now())->setTimezone(config('app.timezone'))->startOfDay();
        $billingAnchorDate = $starts->copy();
        $amount = $this->resolveAmount($plan, $cycle);
        $periodEnds = $amount > 0
            ? $this->periods->calculatePeriodEnd($starts, $cycle, $billingAnchorDate)
            : null;
        $trialEndsAt = $plan->trial_days > 0
            ? $starts->copy()->addDays($plan->trial_days)
            : null;

        $status = $amount <= 0 || $trialEndsAt !== null
            ? SubscriptionStatus::Active
            : SubscriptionStatus::Pending;

        return DB::transaction(function () use ($user, $plan, $cycle, $amount, $starts, $billingAnchorDate, $periodEnds, $trialEndsAt, $changedBy, $status, $requestedStart): Subscription {
            $subscription = Subscription::query()->create([
                'subscription_code' => $this->referenceCodes->next('subscription', 'SUB'),
                'user_id' => $user->id,
                'plan_id' => $plan->id,
                'billing_cycle' => $cycle,
                'amount' => $amount,
                'status' => $status,
                'trial_ends_at' => $trialEndsAt,
                'period_starts' => $status === SubscriptionStatus::Pending ? null : $starts,
                'billing_anchor_date' => $status === SubscriptionStatus::Pending ? null : $billingAnchorDate->toDateString(),
                'period_ends' => $status === SubscriptionStatus::Pending ? null : $periodEnds,
                'cancelled_at' => null,
            ]);

            SubscriptionPlanChange::query()->create([
                'subscription_id' => $subscription->id,
                'from_plan_id' => null,
                'to_plan_id' => $plan->id,
                'from_billing_cycle' => null,
                'to_billing_cycle' => $cycle,
                'from_amount' => null,
                'to_amount' => $amount,
                'changed_by' => $changedBy?->id,
                'reason' => $requestedStart && $status === SubscriptionStatus::Pending
                    ? SubscriptionPlanChange::REQUESTED_START
                    : 'Initial subscription',
                'effective_at' => $starts,
            ]);

            $this->invoices->createInitial($subscription, $changedBy);

            return $subscription->refresh()->load(['plan', 'planChanges']);
        });
    }

    /**
     * Update the user's current (pending, active or suspended) subscription, or subscribe if there is none.
     * Existing subscriptions keep their frequency and require all initial and renewal invoices to be closed.
     *
     * @param array{
     *     ulid: string,
     *     plan_id: int|string,
     *     billing_cycle: string,
     *     amount: int|float|string,
     *     status: string,
     *     payment_due?: string|null,
     *     period_starts: string|null,
     *     billing_anchor_date: string|null,
     *     period_ends: string|null
     * }|null $baseline
     */
    public function syncActiveSubscription(
        User $user,
        Plan $plan,
        string $billingCycle,
        CarbonInterface $periodStarts,
        ?User $changedBy = null,
        ?array $baseline = null,
        ?CarbonInterface $submittedEnd = null,
    ): Subscription {
        $cycle = $this->parseBillingCycle($billingCycle);

        if (! $plan->is_active) {
            throw ValidationException::withMessages([
                'plan_id' => ['This plan is not active.'],
            ]);
        }

        $starts = Carbon::parse($periodStarts)->setTimezone(config('app.timezone'))->startOfDay();
        $amount = $this->resolveAmount($plan, $cycle);
        $trialEndsAt = $plan->trial_days > 0
            ? $starts->copy()->addDays($plan->trial_days)
            : null;

        return DB::transaction(function () use ($user, $plan, $cycle, $amount, $starts, $trialEndsAt, $changedBy, $baseline, $submittedEnd): Subscription {
            $subscription = Subscription::query()
                ->where('user_id', $user->id)
                ->whereIn('status', [
                    SubscriptionStatus::Pending,
                    SubscriptionStatus::Active,
                    SubscriptionStatus::Suspended,
                ])
                ->latest('id')
                ->lockForUpdate()
                ->first();

            $this->assertBaselineMatches($subscription, $baseline);

            if ($subscription === null) {
                return $this->subscribe($user, $plan, $cycle->value, $changedBy, $starts);
            }

            $zone = config('app.timezone');
            $active = $subscription->status === SubscriptionStatus::Active;
            $savedStart = $subscription->period_starts?->setTimezone($zone)->toDateString();
            $startChanged = $savedStart !== $starts->toDateString();
            if ($active && $startChanged) {
                throw ValidationException::withMessages([
                    'period_starts' => 'The active period start is read-only.',
                ]);
            }
            if ($active && $submittedEnd !== null
                && $subscription->period_ends?->setTimezone($zone)->toDateString() !== $submittedEnd->copy()->setTimezone($zone)->toDateString()) {
                throw ValidationException::withMessages([
                    'period_ends' => 'The active period end is read-only.',
                ]);
            }

            if ($startChanged && $this->proration->issuedRenewalReason($subscription) !== null) {
                throw ValidationException::withMessages([
                    'period_starts' => 'The period start cannot change because a renewal invoice was already issued for the current period end.',
                ]);
            }

            if ($subscription->billing_cycle !== $cycle) {
                throw ValidationException::withMessages([
                    'billing_cycle' => 'Billing frequency cannot be changed through Edit User.',
                ]);
            }

            $openInvoice = $subscription->invoices()
                ->whereIn('type', [InvoiceType::Initial, InvoiceType::Renewal])
                ->whereIn('status', [InvoiceStatus::Pending, InvoiceStatus::Partial, InvoiceStatus::Overdue])
                ->lockForUpdate()
                ->first();

            if ($openInvoice !== null) {
                throw ValidationException::withMessages([
                    'subscription' => "Resolve open invoice {$openInvoice->invoice_code} before changing the plan or billing dates.",
                ]);
            }

            if ($subscription->status === SubscriptionStatus::Pending) {
                throw ValidationException::withMessages([
                    'subscription' => 'Review the pending initial invoice under Subscriptions before changing billing.',
                ]);
            }

            $oldCents = Invoice::toCents($subscription->amount);
            $newCents = Invoice::toCents($amount);
            // Free-to-paid assignment skips proration but still respects an issued renewal.
            if ($oldCents === 0 && $newCents > 0 && ($reason = $this->proration->issuedRenewalReason($subscription))) {
                throw ValidationException::withMessages(['plan_id' => $reason]);
            }

            if ($oldCents > 0 && $newCents > $oldCents) {
                if ($startChanged || $plan->trial_days > 0 || $plan->id === $subscription->plan_id) {
                    throw ValidationException::withMessages([
                        'plan_id' => 'Choose a different paid plan without a trial and keep the current period start.',
                    ]);
                }

                return $this->proration->upgrade($subscription, $plan, $newCents, $changedBy);
            }

            if ($subscription->planChanges()->whereNull('invoice_id')->where('proration_amount', '>', 0)->exists()) {
                throw ValidationException::withMessages([
                    'subscription' => 'Pending upgrade charges must be invoiced before changing the billing period or downgrading.',
                ]);
            }

            $planChanged = $subscription->plan_id !== $plan->id
                || $oldCents !== $newCents;

            if ($subscription->period_starts?->isFuture() && $subscription->invoices()
                ->where('type', InvoiceType::Renewal)->where('status', InvoiceStatus::Paid)
                ->where('period_starts', $subscription->period_starts)->exists()) {
                throw ValidationException::withMessages([
                    'subscription' => ['Wait until the prepaid renewal starts before changing this subscription.'],
                ]);
            }

            if ($planChanged) {
                SubscriptionPlanChange::query()->create([
                    'subscription_id' => $subscription->id,
                    'from_plan_id' => $subscription->plan_id,
                    'to_plan_id' => $plan->id,
                    'from_billing_cycle' => $subscription->billing_cycle,
                    'to_billing_cycle' => $cycle,
                    'from_amount' => $subscription->amount,
                    'to_amount' => $amount,
                    'changed_by' => $changedBy?->id,
                    'reason' => 'Admin subscription update',
                    'effective_at' => $starts,
                ]);
            }

            $updates = [
                'plan_id' => $plan->id,
                'amount' => $amount,
                'trial_ends_at' => $trialEndsAt,
            ];

            $fromFree = Invoice::toCents($subscription->amount) === 0 && $amount > 0 && $trialEndsAt === null;
            if ($fromFree && $subscription->status !== SubscriptionStatus::Active) {
                throw ValidationException::withMessages([
                    'subscription' => ['Review the account and any unpaid invoices before assigning a paid plan.'],
                ]);
            }

            if ($fromFree) {
                $updates['status'] = SubscriptionStatus::Pending;
                $updates['billing_anchor_date'] = null;
                $updates['period_starts'] = null;
                $updates['period_ends'] = null;
            } elseif (! $active) {
                $anchor = $startChanged ? $starts : ($subscription->billing_anchor_date ?? $starts);
                $updates['period_starts'] = $starts;
                $updates['period_ends'] = $amount > 0
                    ? $this->periods->calculatePeriodEnd($starts, $cycle, $anchor)
                    : null;
                if ($startChanged) {
                    $updates['billing_anchor_date'] = $starts->toDateString();
                }
            }

            $subscription->update($updates);

            if ($fromFree) {
                $this->invoices->createInitial($subscription, $changedBy);
            }

            return $subscription->refresh()->load(['plan', 'planChanges']);
        });
    }

    /**
     * @param array{
     *     ulid: string,
     *     plan_id: int|string,
     *     billing_cycle: string,
     *     amount: int|float|string,
     *     status: string,
     *     payment_due?: string|null,
     *     period_starts: string|null,
     *     billing_anchor_date: string|null,
     *     period_ends: string|null
     * }|null $baseline
     */
    private function assertBaselineMatches(?Subscription $subscription, ?array $baseline): void
    {
        $matches = $subscription === null && $baseline === null;

        if ($subscription !== null && $baseline !== null) {
            $matches = $subscription->ulid === $baseline['ulid']
                && $subscription->plan_id === (int) $baseline['plan_id']
                && $subscription->billing_cycle->value === $baseline['billing_cycle']
                && Invoice::toCents($subscription->amount) === Invoice::toCents($baseline['amount'])
                && $subscription->status->value === $baseline['status']
                && $subscription->period_starts?->toDateString() === $baseline['period_starts']
                && $subscription->billing_anchor_date?->toDateString() === $baseline['billing_anchor_date']
                && $subscription->period_ends?->toDateString() === $baseline['period_ends'];
        }

        if (! $matches) {
            throw ValidationException::withMessages([
                'subscription' => ['This subscription changed while you were editing it. Refresh the page and review the latest subscription before saving.'],
            ]);
        }
    }

    public function defaultPlan(): Plan
    {
        $plan = Plan::query()->active()->where('is_default', true)->first();

        if ($plan === null) {
            throw ValidationException::withMessages([
                'plan_id' => ['No active default plan is configured.'],
            ]);
        }

        return $plan;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function subscriptionPlanOptions(): array
    {
        return Plan::query()
            ->active()
            ->with(['prices' => fn ($query) => $query->where('is_active', true)])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (Plan $plan) => [
                'id' => $plan->id,
                'name' => $plan->name,
                'slug' => $plan->slug,
                'is_default' => $plan->is_default,
                'trial_days' => $plan->trial_days,
                'prices' => $plan->prices
                    ->map(fn ($price) => [
                        'billing_cycle' => $price->billing_cycle->value,
                        'amount' => (string) $price->amount,
                    ])
                    ->values()
                    ->all(),
            ])
            ->values()
            ->all();
    }

    private function parseBillingCycle(string $billingCycle): BillingCycle
    {
        $cycle = BillingCycle::tryFrom($billingCycle);

        if ($cycle === null) {
            throw ValidationException::withMessages([
                'billing_cycle' => ['Billing cycle must be monthly or yearly.'],
            ]);
        }

        return $cycle;
    }

    private function resolveAmount(Plan $plan, BillingCycle $cycle): float
    {
        $price = $plan->prices()
            ->where('billing_cycle', $cycle)
            ->where('is_active', true)
            ->first();

        return $price !== null ? (float) $price->amount : 0.0;
    }

}
