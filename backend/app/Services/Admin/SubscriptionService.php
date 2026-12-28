<?php

namespace App\Services\Admin;

use App\Enums\InvoiceStatus;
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
    ) {}

    public function subscribe(
        User $user,
        Plan $plan,
        string $billingCycle,
        ?User $changedBy = null,
        ?CarbonInterface $periodStarts = null,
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

        $starts = Carbon::parse($periodStarts ?? now())->startOfDay();
        $amount = $this->resolveAmount($plan, $cycle);
        $periodEnds = $this->calculatePeriodEnd($starts, $cycle, $amount);
        $trialEndsAt = $plan->trial_days > 0
            ? $starts->copy()->addDays($plan->trial_days)
            : null;

        $status = $amount <= 0 || $trialEndsAt !== null
            ? SubscriptionStatus::Active
            : SubscriptionStatus::Pending;

        return DB::transaction(function () use ($user, $plan, $cycle, $amount, $starts, $periodEnds, $trialEndsAt, $changedBy, $status): Subscription {
            $subscription = Subscription::query()->create([
                'subscription_code' => $this->referenceCodes->next('subscription', 'SUB'),
                'user_id' => $user->id,
                'plan_id' => $plan->id,
                'billing_cycle' => $cycle,
                'amount' => $amount,
                'status' => $status,
                'trial_ends_at' => $trialEndsAt,
                'period_starts' => $starts,
                'period_ends' => $periodEnds,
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
                'reason' => 'Initial subscription',
                'effective_at' => $starts,
            ]);

            $this->invoices->createInitial($subscription, $changedBy);

            return $subscription->refresh()->load(['plan', 'planChanges']);
        });
    }

    /**
     * Update the user's current (pending, active or suspended) subscription, or subscribe if there is none.
     * An open invoice without payments is updated to match; a plan change on an invoice with payments is rejected.
     */
    public function syncActiveSubscription(
        User $user,
        Plan $plan,
        string $billingCycle,
        CarbonInterface $periodStarts,
        ?User $changedBy = null,
    ): Subscription {
        $cycle = $this->parseBillingCycle($billingCycle);

        if (! $plan->is_active) {
            throw ValidationException::withMessages([
                'plan_id' => ['This plan is not active.'],
            ]);
        }

        $starts = Carbon::parse($periodStarts)->startOfDay();
        $amount = $this->resolveAmount($plan, $cycle);
        $periodEnds = $this->calculatePeriodEnd($starts, $cycle, $amount);
        $trialEndsAt = $plan->trial_days > 0
            ? $starts->copy()->addDays($plan->trial_days)
            : null;

        $subscription = Subscription::query()
            ->where('user_id', $user->id)
            ->whereIn('status', [
                SubscriptionStatus::Pending,
                SubscriptionStatus::Active,
                SubscriptionStatus::Suspended,
            ])
            ->latest('id')
            ->first();

        if ($subscription === null) {
            return $this->subscribe($user, $plan, $cycle->value, $changedBy, $starts);
        }

        $planChanged = $subscription->plan_id !== $plan->id
            || $subscription->billing_cycle !== $cycle
            || (float) $subscription->amount !== $amount;

        return DB::transaction(function () use ($subscription, $plan, $cycle, $amount, $starts, $periodEnds, $trialEndsAt, $changedBy, $planChanged): Subscription {
            /** @var Invoice|null $openInvoice */
            $openInvoice = $subscription->invoices()
                ->whereIn('status', [InvoiceStatus::Pending, InvoiceStatus::Partial, InvoiceStatus::Overdue])
                ->latest('id')
                ->lockForUpdate()
                ->first();

            if ($planChanged && $openInvoice !== null && Invoice::toCents($openInvoice->amount_paid) > 0) {
                throw ValidationException::withMessages([
                    'plan_id' => ["Invoice {$openInvoice->invoice_code} already has payments. Settle or waive it before changing the plan."],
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

            $subscription->update([
                'plan_id' => $plan->id,
                'billing_cycle' => $cycle,
                'amount' => $amount,
                'trial_ends_at' => $trialEndsAt,
                'period_starts' => $starts,
                'period_ends' => $periodEnds,
            ]);

            if ($subscription->status === SubscriptionStatus::Pending && $trialEndsAt !== null) {
                $subscription->update(['status' => SubscriptionStatus::Active]);
            }

            if ($openInvoice !== null) {
                $this->invoices->refreshFromSubscription($openInvoice, $subscription);
            }

            return $subscription->refresh()->load(['plan', 'planChanges']);
        });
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

    private function calculatePeriodEnd(CarbonInterface $starts, BillingCycle $cycle, float $amount): ?Carbon
    {
        if ($amount <= 0) {
            return null;
        }

        $start = Carbon::parse($starts)->startOfDay();

        return $cycle === BillingCycle::Yearly
            ? $start->copy()->addYearNoOverflow()
            : $start->copy()->addMonthNoOverflow();
    }
}