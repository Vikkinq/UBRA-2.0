<?php

namespace App\Http\Resources\Admin;

use App\Models\Subscription;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Subscription */
class SubscriptionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'ulid' => $this->ulid,
            'subscription_code' => $this->subscription_code,
            'status' => $this->status->value,
            'billing_cycle' => $this->billing_cycle->value,
            'amount' => (string) $this->amount,
            'period_starts' => $this->period_starts?->toDateString(),
            'period_ends' => $this->period_ends?->toDateString(),
            'trial_ends_at' => $this->trial_ends_at?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'user' => $this->whenLoaded('user', fn () => [
                'ulid' => $this->user->ulid,
                'user_code' => $this->user->user_code,
                'name' => $this->user->name,
                'email' => $this->user->email,
            ]),
            'plan' => $this->whenLoaded('plan', fn () => [
                'ulid' => $this->plan->ulid,
                'name' => $this->plan->name,
                'slug' => $this->plan->slug,
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}