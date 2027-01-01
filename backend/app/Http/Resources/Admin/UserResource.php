<?php

namespace App\Http\Resources\Admin;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'ulid' => $this->ulid,
            'user_code' => $this->user_code,
            'name' => $this->name,
            'username' => $this->username,
            'email' => $this->email,
            'contact' => $this->contact,
            'avatar_url' => $this->avatar_url,
            'status' => $this->status,
            'role' => $this->roles->first()?->name,
            'roles' => $this->roles->pluck('name')->values()->all(),
            'counts' => $this->when(
                $this->applications_count !== null
                    || $this->job_interviews_count !== null
                    || $this->documents_count !== null,
                [
                    'applications' => (int) ($this->applications_count ?? 0),
                    'interviews' => (int) ($this->job_interviews_count ?? 0),
                    'documents' => (int) ($this->documents_count ?? 0),
                ],
            ),
            'subscription' => $this->whenLoaded('currentSubscription', function () {
                $subscription = $this->currentSubscription;

                if ($subscription === null) {
                    return null;
                }

                return [
                    'ulid' => $subscription->ulid,
                    'subscription_code' => $subscription->subscription_code,
                    'plan_id' => $subscription->plan_id,
                    'plan_name' => $subscription->relationLoaded('plan') ? $subscription->plan?->name : null,
                    'billing_cycle' => $subscription->billing_cycle->value,
                    'amount' => (string) $subscription->amount,
                    'status' => $subscription->status->value,
                    'payment_due' => $subscription->period_starts === null
                        ? $subscription->invoices()->where('type', 'initial')->latest('id')->first()?->due_at?->toDateString()
                        : null,
                    'period_starts' => $subscription->period_starts?->toDateString(),
                    'billing_anchor_date' => $subscription->billing_anchor_date?->toDateString(),
                    'period_ends' => $subscription->period_ends?->toDateString(),
                ];
            }),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
