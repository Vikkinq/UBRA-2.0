<?php

namespace App\Services\Admin;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\SubscriptionStatus;
use App\Models\Invoice;
use App\Models\Subscription;
use App\Models\User;
use App\Support\UserAccountStatus;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SubscriptionRenewalService
{
    public const RENEWAL_LEAD_DAYS = 5;

    public function __construct(
        private readonly SubscriptionPeriodService $periods,
        private readonly InvoiceService $invoices,
    ) {}

    public function existing(Subscription $subscription, string $start): ?Invoice
    {
        return $subscription->invoices()->where('type', InvoiceType::Renewal)
            ->whereDate('period_starts', $start)->first();
    }

    public function ineligible(Subscription $subscription): ?string
    {
        if ($subscription->status !== SubscriptionStatus::Active || $subscription->trial_ends_at
            || Invoice::toCents($subscription->amount) <= 0
            || ! $subscription->user()->where('status', UserAccountStatus::Active)->exists()) {
            return 'Only active paid accounts without a trial can renew.';
        }

        if (! $subscription->billing_anchor_date || ! $subscription->period_ends
            || $subscription->billing_anchor_date->gte($subscription->period_ends)) {
            return 'Review the billing anniversary and paid period before renewal.';
        }

        if (! $subscription->invoices()->where('type', InvoiceType::Initial)
            ->where('status', InvoiceStatus::Paid)->where('total', '>', 0)
            ->whereColumn('amount_paid', '>=', 'total')->exists()) {
            return 'A fully paid initial invoice is required.';
        }

        return null;
    }

    private function pending(Subscription $subscription, string $start): HasMany
    {
        return $subscription->planChanges()
            ->where('cycle_ends_on', $start)
            ->whereNull('invoice_id')
            ->where('proration_amount', '>', 0)
            ->orderBy('id');
    }

    /** @return array<string, mixed> */
    public function preview(Subscription $subscription): array
    {
        $zone = config('app.timezone');
        $start = $subscription->period_ends?->setTimezone($zone)->startOfDay();
        $existing = $start ? $this->existing($subscription, $start->toDateString()) : null;
        if ($existing) {
            return [
                'invoice' => $existing->ulid,
                'message' => $existing->status === InvoiceStatus::Cancelled
                    ? 'Cancelled renewal requires staff review.' : 'Renewal already issued.',
            ];
        }

        if ($reason = $this->ineligible($subscription)) {
            return ['message' => $reason];
        }

        $changes = $this->pending($subscription, $start->toDateString())->get();
        $lines = $changes->map->adjustmentLine()->all();
        $today = Carbon::today($zone);
        $opens = $start->copy()->subDays(self::RENEWAL_LEAD_DAYS);
        if ($today->lt($opens)) {
            return ['adjustments' => $lines, 'message' => 'Renewal invoicing opens on '.$opens->toDateString().'.'];
        }
        if ($today->gt($start)) {
            return ['adjustments' => $lines, 'message' => 'The generation window has passed. Staff review is required.'];
        }

        $adjustments = $changes->sum(fn ($change) => Invoice::toCents($change->proration_amount));

        return [
            'start' => $start->toDateString(),
            'end' => $this->periods->calculatePeriodEnd($start, $subscription->billing_cycle, $subscription->billing_anchor_date)->toDateString(),
            'recurring' => $subscription->amount,
            'adjustments' => $lines,
            'amount' => Invoice::fromCents(Invoice::toCents($subscription->amount) + $adjustments),
        ];
    }

    public function issue(Subscription $subscription, string $expectedStart, User $actor): Invoice
    {
        return DB::transaction(function () use ($subscription, $expectedStart, $actor) {
            $locked = Subscription::query()->lockForUpdate()->findOrFail($subscription->id);
            if ($existing = $this->existing($locked, $expectedStart)) {
                return $existing;
            }

            if ($locked->period_ends?->toDateString() !== $expectedStart) {
                throw ValidationException::withMessages(['subscription' => 'The period changed. Refresh and review the renewal.']);
            }

            $preview = $this->preview($locked);
            if (isset($preview['message'])) {
                throw ValidationException::withMessages(['subscription' => $preview['message']]);
            }

            try {
                // Roll back to a savepoint before looking up a competing insert on PostgreSQL.
                return DB::transaction(function () use ($locked, $expectedStart, $preview, $actor) {
                    $invoice = $this->invoices->createRenewal(
                        $locked, Carbon::parse($expectedStart), Carbon::parse($preview['end']), $actor, $preview['amount'],
                    );
                    $this->pending($locked, $expectedStart)->update(['invoice_id' => $invoice->id]);

                    return $invoice;
                });
            } catch (UniqueConstraintViolationException $exception) {
                return $this->existing($locked, $expectedStart) ?? throw $exception;
            }
        });
    }

    // PaymentService holds both locks and has applied the payment to the in-memory balance.
    public function applyPayment(Subscription $subscription, Invoice $invoice, Carbon $paidAt): void
    {
        if ($reason = $this->ineligible($subscription)) {
            throw ValidationException::withMessages(['invoice' => $reason]);
        }

        $start = $subscription->period_ends->setTimezone(config('app.timezone'))->startOfDay();
        $end = $this->periods->calculatePeriodEnd($start, $subscription->billing_cycle, $subscription->billing_anchor_date);
        $changes = $invoice->adjustments()->lockForUpdate()->get();
        $invoice->setRelation('adjustments', $changes);
        $invalidAdjustment = $changes->contains(fn ($change) =>
            $change->subscription_id !== $subscription->id
            || ! $change->cycle_starts_on?->isSameDay($subscription->period_starts)
            || ! $change->cycle_ends_on?->isSameDay($start)
            || Invoice::toCents($change->proration_amount) <= 0
        );
        $expectedTotal = Invoice::toCents($invoice->subtotal)
            - Invoice::toCents($invoice->discount) + Invoice::toCents($invoice->tax);

        if ($invoice->subscription_id !== $subscription->id || $invoice->user_id !== $subscription->user_id
            || $invoice->plan_id !== $subscription->plan_id || $invoice->billing_cycle !== $subscription->billing_cycle
            || $invalidAdjustment || $invoice->recurringCents() !== Invoice::toCents($subscription->amount)
            || $expectedTotal !== Invoice::toCents($invoice->total)
            || ! $invoice->period_starts?->equalTo($start)
            || ! $invoice->due_at?->isSameDay($start)
            || ! $invoice->period_ends?->equalTo($end) || $end->lte(now(config('app.timezone')))) {
            throw ValidationException::withMessages(['invoice' => 'The renewal is expired or no longer matches the subscription. Staff review is required.']);
        }

        if ($invoice->balanceInCents() === 0) {
            $this->invoices->settle($invoice, InvoiceStatus::Paid, $paidAt, $subscription);
            $subscription->update([
                'period_starts' => $invoice->period_starts,
                'period_ends' => $invoice->period_ends,
            ]);
        }
    }
}
