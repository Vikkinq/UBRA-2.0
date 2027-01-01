<?php

namespace App\Http\Resources\Admin;

use App\Models\Invoice;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Invoice */
class InvoiceResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'ulid' => $this->ulid,
            'invoice_code' => $this->invoice_code,
            'type' => $this->type->value,
            'status' => $this->status->value,
            'billing_cycle' => $this->billing_cycle->value,
            'period_starts' => $this->period_starts?->toDateString(),
            'period_ends' => $this->period_ends?->toDateString(),
            'recurring' => $this->whenLoaded('adjustments', fn () => Invoice::fromCents($this->resource->recurringCents())),
            'adjustments' => $this->whenLoaded('adjustments', fn () => $this->adjustments->map->adjustmentLine()->all()),
            'subtotal' => (string) $this->subtotal,
            'discount' => (string) $this->discount,
            'tax' => (string) $this->tax,
            'total' => (string) $this->total,
            'amount_paid' => (string) $this->amount_paid,
            'balance' => $this->balance(),
            'issued_at' => $this->issued_at?->toIso8601String(),
            'due_at' => $this->due_at?->toIso8601String(),
            'paid_at' => $this->paid_at?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'notes' => $this->notes,
            'user' => $this->whenLoaded('user', fn () => $this->user === null ? null : [
                'ulid' => $this->user->ulid,
                'user_code' => $this->user->user_code,
                'name' => $this->user->name,
                'email' => $this->user->email,
            ]),
            'plan' => $this->whenLoaded('plan', fn () => $this->plan === null ? null : [
                'ulid' => $this->plan->ulid,
                'name' => $this->plan->name,
                'slug' => $this->plan->slug,
            ]),
            'subscription' => $this->whenLoaded('subscription', fn () => $this->subscription === null ? null : [
                'ulid' => $this->subscription->ulid,
                'subscription_code' => $this->subscription->subscription_code,
                'status' => $this->subscription->status->value,
            ]),
            'recorded_by' => $this->whenLoaded('recordedBy', fn () => $this->recordedBy === null ? null : [
                'ulid' => $this->recordedBy->ulid,
                'name' => $this->recordedBy->name,
            ]),
            'payments' => PaymentResource::collection($this->whenLoaded('payments')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
