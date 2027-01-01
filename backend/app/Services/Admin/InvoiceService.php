<?php

namespace App\Services\Admin;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\SubscriptionStatus;
use App\Models\Invoice;
use App\Models\Subscription;
use App\Models\User;
use App\Services\ReferenceCodeService;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InvoiceService
{
    private const INITIAL_DUE_DAYS = 7;

    public function initialDueDate(CarbonInterface $issuedAt): CarbonInterface
    {
        return $issuedAt->copy()->setTimezone(config('app.timezone'))->startOfDay()->addDays(self::INITIAL_DUE_DAYS);
    }

    public function __construct(private readonly ReferenceCodeService $referenceCodes) {}

    public function createRenewal(Subscription $subscription, CarbonInterface $start, CarbonInterface $end, User $actor, string $subtotal): Invoice
    {
        return $subscription->invoices()->create([
            'invoice_code' => $this->referenceCodes->next('invoice', 'INV'),
            'user_id' => $subscription->user_id,
            'plan_id' => $subscription->plan_id,
            'type' => InvoiceType::Renewal,
            'billing_cycle' => $subscription->billing_cycle,
            'period_starts' => $start,
            'period_ends' => $end,
            'subtotal' => $subtotal,
            'total' => $subtotal,
            'status' => InvoiceStatus::Pending,
            'issued_at' => now(),
            'due_at' => $start,
            'recorded_by' => $actor->id,
        ]);
    }

    public function createInitial(Subscription $subscription, ?User $recordedBy = null): Invoice
    {
        $issuedAt = now(config('app.timezone'));
        $invoice = new Invoice([
            'invoice_code' => $this->referenceCodes->next('invoice', 'INV'),
            'user_id' => $subscription->user_id,
            'subscription_id' => $subscription->id,
            'type' => InvoiceType::Initial,
            'discount' => 0,
            'tax' => 0,
            'amount_paid' => 0,
            'status' => InvoiceStatus::Pending,
            'issued_at' => $issuedAt,
            'recorded_by' => $recordedBy?->id,
            'plan_id' => $subscription->plan_id,
            'billing_cycle' => $subscription->billing_cycle,
            'period_starts' => $subscription->period_starts,
            'period_ends' => $subscription->period_ends,
            'subtotal' => $subscription->amount,
            'total' => $subscription->amount,
            'due_at' => $subscription->trial_ends_at ?? $subscription->period_starts ?? $this->initialDueDate($issuedAt),
        ]);
        $invoice->save();

        if (Invoice::toCents($invoice->total) <= 0) {
            $this->settle($invoice, InvoiceStatus::Paid, now());
        }

        return $invoice;
    }

    public function cancel(Invoice $invoice, User $recordedBy, ?string $reason = null): Invoice
    {
        return DB::transaction(function () use ($invoice, $recordedBy, $reason): Invoice {
            $locked = $this->lockForBillingWrite($invoice);
            $subscription = $locked['subscription'];
            $invoice = $locked['invoice'];

            if (! $invoice->status->isOpen()) {
                throw ValidationException::withMessages([
                    'invoice' => ['Only unpaid invoices can be cancelled.'],
                ]);
            }

            if ($invoice->balanceInCents() <= 0) {
                throw ValidationException::withMessages([
                    'invoice' => ['This invoice has no outstanding balance to cancel.'],
                ]);
            }

            if ($invoice->payments()->exists()) {
                throw ValidationException::withMessages([
                    'invoice' => ['This invoice already has payments and cannot be cancelled.'],
                ]);
            }

            $invoice->update([
                'status' => InvoiceStatus::Cancelled,
                'cancelled_at' => now(),
                'recorded_by' => $recordedBy->id,
                'notes' => $this->appendNote($invoice->notes, $reason),
            ]);

            if ($invoice->type === InvoiceType::Initial && $subscription->status === SubscriptionStatus::Pending) {
                $subscription->update([
                    'status' => SubscriptionStatus::Cancelled,
                    'cancelled_at' => now(),
                ]);
            }

            return $invoice;
        });
    }

    public function waive(Invoice $invoice, User $recordedBy, ?string $notes = null): Invoice
    {
        return DB::transaction(function () use ($invoice, $recordedBy, $notes): Invoice {
            $locked = $this->lockForBillingWrite($invoice);
            $subscription = $locked['subscription'];
            $invoice = $locked['invoice'];

            if (! $invoice->status->isOpen()) {
                throw ValidationException::withMessages([
                    'invoice' => ['Only unpaid invoices can be waived.'],
                ]);
            }

            if ($invoice->balanceInCents() <= 0) {
                throw ValidationException::withMessages([
                    'invoice' => ['This invoice has no outstanding balance to waive.'],
                ]);
            }

            if ($invoice->type === InvoiceType::Initial && $invoice->period_starts === null) {
                throw ValidationException::withMessages([
                    'invoice' => ['Prepaid activation requires full payment. Cancel this invoice instead of waiving it.'],
                ]);
            }

            $invoice->fill([
                'recorded_by' => $recordedBy->id,
                'notes' => $this->appendNote($invoice->notes, $notes),
            ]);

            return $this->settle($invoice, InvoiceStatus::Waived, now());
        });
    }

    /**
     * Lock a billing subscription before locking its invoice to keep a consistent billing lock order.
     *
     * @return array{subscription: Subscription, invoice: Invoice}
     */
    public function lockForBillingWrite(Invoice $invoice): array
    {
        $invoiceReference = Invoice::query()
            ->select(['id', 'subscription_id'])
            ->findOrFail($invoice->id);

        $subscription = Subscription::query()
            ->lockForUpdate()
            ->findOrFail($invoiceReference->subscription_id);

        $lockedInvoice = Invoice::query()
            ->whereKey($invoiceReference->id)
            ->where('subscription_id', $subscription->id)
            ->lockForUpdate()
            ->firstOrFail();

        return [
            'subscription' => $subscription,
            'invoice' => $lockedInvoice,
        ];
    }

    public function settle(
        Invoice $invoice,
        InvoiceStatus $status,
        CarbonInterface $paidAt,
    ): Invoice {
        $invoice->status = $status;
        $invoice->paid_at = $paidAt;
        $invoice->save();

        return $invoice;
    }

    private function appendNote(?string $existing, ?string $note): ?string
    {
        $note = trim((string) $note);

        if ($note === '') {
            return $existing;
        }

        return filled($existing) ? $existing."\n".$note : $note;
    }
}
