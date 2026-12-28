<?php

namespace App\Http\Resources\Admin;

use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Payment */
class PaymentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'ulid' => $this->ulid,
            'payment_code' => $this->payment_code,
            'amount' => (string) $this->amount,
            'method' => $this->method->value,
            'transaction_no' => $this->transaction_no,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'notes' => $this->notes,
            'invoice' => $this->whenLoaded('invoice', fn () => [
                'ulid' => $this->invoice->ulid,
                'invoice_code' => $this->invoice->invoice_code,
            ]),
            'user' => $this->whenLoaded('user', fn () => $this->user === null ? null : [
                'ulid' => $this->user->ulid,
                'user_code' => $this->user->user_code,
                'name' => $this->user->name,
                'email' => $this->user->email,
            ]),
            'recorded_by' => $this->whenLoaded('recordedBy', fn () => $this->recordedBy === null ? null : [
                'ulid' => $this->recordedBy->ulid,
                'name' => $this->recordedBy->name,
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
