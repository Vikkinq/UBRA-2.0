<?php

namespace App\Services\Admin;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\SubscriptionStatus;
use App\Support\UserAccountStatus;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\User;
use App\Services\ReferenceCodeService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PaymentService
{
    public function __construct(
        private readonly ReferenceCodeService $referenceCodes,
        private readonly InvoiceService $invoices,
        private readonly SubscriptionPeriodService $periods,
        private readonly SubscriptionRenewalService $renewals,
    ) {}

    /**
     * @param  array{amount?: string|int|float|null, method: string, transaction_no?: string|null, paid_at?: string|null, notes?: string|null}  $data
     */
    public function record(Invoice $invoice, array $data, ?User $recordedBy = null): Payment
    {
        return DB::transaction(function () use ($invoice, $data, $recordedBy): Payment {
            $locked = $this->invoices->lockForBillingWrite($invoice);
            /** @var Subscription $subscription */
            $subscription = $locked['subscription'];
            $invoice = $locked['invoice'];

            if (! $invoice->status->isOpen()) {
                throw ValidationException::withMessages([
                    'invoice' => ['Payments can only be recorded on unpaid invoices.'],
                ]);
            }

            $balanceCents = $invoice->balanceInCents();
            if ($balanceCents <= 0) {
                throw ValidationException::withMessages([
                    'invoice' => ['This invoice has no remaining balance.'],
                ]);
            }

            $amountCents = isset($data['amount']) && $data['amount'] !== ''
                ? Invoice::toCents($data['amount'])
                : $balanceCents;

            if ($amountCents <= 0) {
                throw ValidationException::withMessages([
                    'amount' => ['Amount must be greater than zero.'],
                ]);
            }

            if ($amountCents > $balanceCents) {
                throw ValidationException::withMessages([
                    'amount' => ['Amount cannot be more than the remaining balance of '.Invoice::fromCents($balanceCents).'.'],
                ]);
            }

            $zone = config('app.timezone');
            $paidAt = filled($data['paid_at'] ?? null)
                ? Carbon::parse($data['paid_at'], $zone)->setTimezone($zone)
                : now($zone);
            // Legacy initial invoices already carry their assigned coverage.
            $prepaid = $invoice->type === InvoiceType::Initial && $invoice->period_starts === null
                && $subscription->trial_ends_at === null;
            $renewal = $invoice->type === InvoiceType::Renewal;
            if ($prepaid && ($subscription->status !== SubscriptionStatus::Pending
                || ! $subscription->user()->where('status', UserAccountStatus::Active)->exists())) {
                throw ValidationException::withMessages(['invoice' => 'Review this account before accepting activation payment.']);
            }
            if (($renewal || $prepaid) && $paidAt->gt(now($zone))) {
                throw ValidationException::withMessages(['paid_at' => 'The payment cannot be in the future.']);
            }

            $payment = Payment::query()->create([
                'payment_code' => $this->referenceCodes->next('payment', 'PAY'),
                'invoice_id' => $invoice->id,
                'subscription_id' => $invoice->subscription_id,
                'user_id' => $invoice->user_id,
                'amount' => Invoice::fromCents($amountCents),
                'method' => $data['method'],
                'transaction_no' => $data['transaction_no'] ?? null,
                'paid_at' => $paidAt,
                'recorded_by' => $recordedBy?->id,
                'notes' => $data['notes'] ?? null,
            ]);

            $invoice->amount_paid = Invoice::fromCents(Invoice::toCents($invoice->amount_paid) + $amountCents);

            $full = $invoice->balanceInCents() === 0;
            if ($full && ($prepaid || $renewal)) {
                $paidAt = Carbon::parse($invoice->payments()->max('paid_at'), $zone)->setTimezone($zone);
                if ($paidAt->gt(now($zone))) {
                    throw ValidationException::withMessages(['paid_at' => 'Review the future payment on this invoice.']);
                }
            }

            if ($renewal) {
                $this->renewals->applyPayment($subscription, $invoice, $paidAt);
            } elseif ($full) {
                if ($prepaid) {
                    $start = $paidAt->copy()->startOfDay();
                    $end = $this->periods->calculatePeriodEnd($start, $invoice->billing_cycle, $start);
                    $invoice->period_starts = $start;
                    $invoice->period_ends = $end;
                    $subscription->fill([
                        'billing_anchor_date' => $start->toDateString(),
                        'period_starts' => $start,
                        'period_ends' => $end,
                    ]);
                }
                $this->invoices->settle($invoice, InvoiceStatus::Paid, $paidAt, $subscription);
            }

            if (! $full) {
                $invoice->status = InvoiceStatus::Partial;
                $invoice->save();
            }

            return $payment;
        });
    }
}
