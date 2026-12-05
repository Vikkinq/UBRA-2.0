<?php

namespace App\Http\Resources\Admin;

use App\Models\Plan;
use App\Support\BillingCycle;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Plan */
class PlanResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $monthly = $this->relationLoaded('prices')
            ? $this->prices->firstWhere('billing_cycle', BillingCycle::Monthly)
            : null;
        $yearly = $this->relationLoaded('prices')
            ? $this->prices->firstWhere('billing_cycle', BillingCycle::Yearly)
            : null;

        $features = $this->whenLoaded('features', function () {
            return $this->features
                ->sortBy([
                    ['pivot.value', 'asc'],
                    ['sort_order', 'asc'],
                    ['name', 'asc'],
                ])
                ->values()
                ->map(fn ($feature) => [
                    'id' => $feature->id,
                    'key' => $feature->key,
                    'name' => $feature->name,
                    'group' => $feature->group,
                    'is_quantifiable' => $feature->is_quantifiable,
                    'value' => $feature->pivot->value,
                ])
                ->all();
        }, []);

        return [
            'ulid' => $this->ulid,
            'plan_code' => $this->plan_code,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'trial_days' => $this->trial_days,
            'is_default' => $this->is_default,
            'is_active' => $this->is_active,
            'is_public' => $this->is_public,
            'sort_order' => $this->sort_order,
            'monthly_amount' => $monthly ? (string) $monthly->amount : null,
            'yearly_amount' => $yearly ? (string) $yearly->amount : null,
            'features' => $features,
            'features_count' => $this->whenLoaded('features', fn () => $this->features->count(), 0),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}