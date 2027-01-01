<?php

namespace App\Services\Admin;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\SubscriptionStatus;
use App\Models\Invoice;
use App\Models\Subscription;
use App\Models\SubscriptionPlanChange;
use App\Support\UserAccountStatus;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SubscriptionApprovalService
{
    public function __construct(private readonly SubscriptionPeriodService $periods) {}

    private function initial(Subscription $subscription, bool $lock): ?Invoice
    {
        // Free-to-paid assignments can have an earlier zero-price initial invoice.
        $query = $subscription->invoices()->where('type', InvoiceType::Initial)->latest('id');

        return ($lock ? $query->lockForUpdate() : $query)->first();
    }

    /** @return array{state: string, message: string} */
    private function eligibility(Subscription $subscription, ?Invoice $invoice): array
    {
        if ($subscription->status !== SubscriptionStatus::Pending || $subscription->trial_ends_at
            || $subscription->cancelled_at || ! $subscription->user()->where('status', UserAccountStatus::Active)->exists()
            || ! $invoice || $invoice->user_id !== $subscription->user_id
            || $invoice->plan_id !== $subscription->plan_id || $invoice->billing_cycle !== $subscription->billing_cycle
            || $invoice->subtotal !== $subscription->amount || Invoice::toCents($subscription->amount) <= 0
            || Invoice::toCents($invoice->total) <= 0
            || Invoice::toCents($invoice->total) !== Invoice::toCents($invoice->subtotal)
                - Invoice::toCents($invoice->discount) + Invoice::toCents($invoice->tax)
            || $invoice->cancelled_at || in_array($invoice->status, [InvoiceStatus::Cancelled, InvoiceStatus::Waived], true)) {
            return ['state' => 'review', 'message' => 'Review the subscription and initial invoice before approval.'];
        }

        if ($subscription->period_starts || $subscription->period_ends || $subscription->billing_anchor_date
            || $invoice->period_starts || $invoice->period_ends) {
            return ['state' => 'review', 'message' => 'Existing coverage dates require staff review.'];
        }

        if ($invoice->status->isOpen()) {
            return ['state' => 'awaiting', 'message' => 'Awaiting payment'];
        }

        if ($invoice->status !== InvoiceStatus::Paid || ! $invoice->paid_at || $invoice->balanceInCents() !== 0) {
            return ['state' => 'review', 'message' => 'Review the initial invoice settlement.'];
        }

        return ['state' => 'ready', 'message' => 'Ready for approval'];
    }

    // Older pending accounts and Free-to-paid changes use the approval day.
    private function coverage(Subscription $subscription): array
    {
        $zone = config('app.timezone');
        $assignment = $subscription->planChanges()->latest('id')->first();
        $start = $assignment?->reason === SubscriptionPlanChange::REQUESTED_START
            ? $assignment->effective_at->setTimezone($zone)->startOfDay()
            : now($zone)->startOfDay();

        return [
            'period_starts' => $start,
            'period_ends' => $this->periods->calculatePeriodEnd($start, $subscription->billing_cycle, $start),
        ];
    }

    public function preview(Subscription $subscription): ?array
    {
        if ($subscription->status !== SubscriptionStatus::Pending) {
            return null;
        }

        $invoice = $this->initial($subscription, false);

        $check = $this->eligibility($subscription, $invoice);
        $preview = ['due_on' => $invoice?->due_at?->toDateString()];
        if ($check['state'] !== 'review') {
            $coverage = $this->coverage($subscription);
            $preview['start'] = $coverage['period_starts']->toDateString();
            $preview['end'] = $coverage['period_ends']->toDateString();
            if ($coverage['period_ends']->lte(now(config('app.timezone')))) {
                $check = ['state' => 'review', 'message' => 'The requested period has ended. Staff review is required.'];
            }
        }

        return $check + $preview;
    }

    public function approve(Subscription $subscription): Subscription
    {
        return DB::transaction(function () use ($subscription) {
            $locked = Subscription::query()->lockForUpdate()->findOrFail($subscription->id);
            if ($locked->status !== SubscriptionStatus::Pending) {
                throw ValidationException::withMessages(['subscription' => 'Only a pending subscription can be approved. Refresh the page.']);
            }

            $invoice = $this->initial($locked, true);
            $check = $this->eligibility($locked, $invoice);
            if ($check['state'] !== 'ready') {
                throw ValidationException::withMessages(['subscription' => $check['message']]);
            }

            $coverage = $this->coverage($locked);
            if ($coverage['period_ends']->lte(now(config('app.timezone')))) {
                throw ValidationException::withMessages(['subscription' => 'The requested period has ended. Staff review is required.']);
            }
            $invoice->update($coverage);
            $locked->update($coverage + [
                'billing_anchor_date' => $coverage['period_starts']->toDateString(),
                'status' => SubscriptionStatus::Active,
            ]);

            return $locked;
        });
    }
}
