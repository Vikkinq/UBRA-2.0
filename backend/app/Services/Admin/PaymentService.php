<?php

namespace App\Services\Admin;

use App\Enums\InvoiceStatus;
use App\Models\Invoice;
use App\Models\Payment;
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
    ) {}

    /**
     * @param  array{amount?: string|int|float|null, method: string, transaction_no?: string|null, paid_at?: string|null, notes?: string|null}  $data
     */
    public function record(Invoice $invoice, array $data, ?User $recordedBy = null): Payment
    {
        return DB::transaction(function () use ($invoice, $data, $recordedBy): Payment {
            /** @var Invoice $invoice */
            $invoice = Invoice::query()->lockForUpdate()->findOrFail($invoice->id);

            if (! $invoice->status->isOpen()) {
                throw ValidationException::withMessages([
                    'invoice' => ['Payments can only be recorded on unpaid invoices.'],
                ]);
            }

            $balanceCents = $invoice->balanceInCents();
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

            $paidAt = filled($data['paid_at'] ?? null) ? Carbon::parse($data['paid_at']) : now();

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

            if ($invoice->balanceInCents() === 0) {
                $this->invoices->settle($invoice, InvoiceStatus::Paid, $paidAt);
            } else {
                $invoice->status = InvoiceStatus::Partial;
                $invoice->save();
            }

            return $payment;
        });
    }
}
