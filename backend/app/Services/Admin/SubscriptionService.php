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

        return DB::transaction(function () use ($user, $plan, $cycle, $amount, $starts, $billingAnchorDate, $periodEnds, $trialEndsAt, $changedBy, $status): Subscription {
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
                'reason' => 'Initial subscription',
                'effective_at' => $starts,
            ]);

            $this->invoices->createInitial($subscription, $changedBy, $starts);

            return $subscription->refresh()->load(['plan', 'planChanges']);
        });
    }

    /**
     * Update the user's current (pending, active or suspended) subscription, or subscribe if there is none.
     * An open invoice without payments is updated to match; a plan change on an invoice with payments is rejected.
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

        return DB::transaction(function () use ($user, $plan, $cycle, $amount, $starts, $trialEndsAt, $changedBy, $baseline): Subscription {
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

            $startChanged = ($baseline['period_starts'] ?? null) !== $starts->toDateString();
            $oldCents = Invoice::toCents($subscription->amount);
            $newCents = Invoice::toCents($amount);
            if ($oldCents > 0 && $newCents > $oldCents && $subscription->billing_cycle === $cycle) {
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

            $billingAnchorDate = $startChanged
                ? $starts->copy()
                : ($subscription->billing_anchor_date ?? $starts->copy());
            $periodEnds = $amount > 0
                ? $this->periods->calculatePeriodEnd($starts, $cycle, $billingAnchorDate)
                : null;
            $planChanged = $subscription->plan_id !== $plan->id
                || $subscription->billing_cycle !== $cycle
                || (float) $subscription->amount !== $amount;

            /** @var Invoice|null $openInvoice */
            $openInvoice = $subscription->invoices()
                ->whereIn('status', [InvoiceStatus::Pending, InvoiceStatus::Partial, InvoiceStatus::Overdue])
                ->latest('id')
                ->lockForUpdate()
                ->first();

            if ($openInvoice !== null && (! $openInvoice->status->isOpen() || $openInvoice->balanceInCents() <= 0)) {
                throw ValidationException::withMessages([
                    'invoice' => ['The open invoice changed while the subscription was being edited. Refresh and try again.'],
                ]);
            }

            if ($subscription->period_starts === null && ($baseline['payment_due'] ?? null) !== $openInvoice?->due_at?->toDateString()) {
                throw ValidationException::withMessages([
                    'subscription' => ['The payment due date changed. Refresh and review the subscription.'],
                ]);
            }

            if ($openInvoice?->type === InvoiceType::Renewal) {
                throw ValidationException::withMessages([
                    'subscription' => ['Resolve the issued renewal invoice before changing this subscription.'],
                ]);
            }

            if ($subscription->period_starts?->isFuture() && $subscription->invoices()
                ->where('type', InvoiceType::Renewal)->where('status', InvoiceStatus::Paid)
                ->where('period_starts', $subscription->period_starts)->exists()) {
                throw ValidationException::withMessages([
                    'subscription' => ['Wait until the prepaid renewal starts before changing this subscription.'],
                ]);
            }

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

            $updates = [
                'plan_id' => $plan->id,
                'billing_cycle' => $cycle,
                'amount' => $amount,
                'trial_ends_at' => $trialEndsAt,
                'period_starts' => $starts,
                'period_ends' => $periodEnds,
            ];

            $fromFree = Invoice::toCents($subscription->amount) === 0 && $amount > 0 && $trialEndsAt === null;
            if ($fromFree && ($openInvoice || $subscription->status !== SubscriptionStatus::Active)) {
                throw ValidationException::withMessages([
                    'subscription' => ['Review the account and any unpaid invoices before assigning a paid plan.'],
                ]);
            }

            if ($fromFree || ($subscription->status === SubscriptionStatus::Pending && $subscription->period_starts === null
                && $amount > 0 && $trialEndsAt === null)) {
                $updates['status'] = SubscriptionStatus::Pending;
                $updates['billing_anchor_date'] = null;
                $updates['period_starts'] = null;
                $updates['period_ends'] = null;
            } elseif ($startChanged) {
                $updates['billing_anchor_date'] = $starts->toDateString();
            }

            $subscription->update($updates);

            if ($subscription->status === SubscriptionStatus::Pending && $trialEndsAt !== null) {
                $subscription->update(['status' => SubscriptionStatus::Active]);
            }

            if ($fromFree) {
                $this->invoices->createInitial($subscription, $changedBy, $starts);
            } elseif ($openInvoice !== null) {
                $this->invoices->refreshFromSubscription($openInvoice, $subscription, $starts);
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
