<?php

namespace App\Services\Admin;

use App\Models\Feature;
use App\Models\Plan;
use App\Support\BillingCycle;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PlanService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Plan
    {
        return DB::transaction(function () use ($data) {
            $plan = Plan::query()->create($this->planAttributes($data));

            $this->applyDefaultFlag($plan, (bool) ($data['is_default'] ?? false));
            $this->syncPrices($plan, $data);
            $this->syncFeatures($plan, $data['features'] ?? []);

            return $this->reload($plan);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Plan $plan, array $data): Plan
    {
        return DB::transaction(function () use ($plan, $data) {
            $plan->fill($this->planAttributes($data, $plan));
            $plan->save();

            $this->applyDefaultFlag($plan, (bool) ($data['is_default'] ?? $plan->is_default));
            $this->syncPrices($plan, $data);
            $this->syncFeatures($plan, $data['features'] ?? []);

            return $this->reload($plan);
        });
    }

    public function softDelete(Plan $plan): void
    {
        if ($plan->is_default) {
            throw ValidationException::withMessages([
                'plan' => ['The default plan cannot be deleted.'],
            ]);
        }

        $plan->delete();
    }

    public function restore(Plan $plan): Plan
    {
        if (! $plan->trashed()) {
            abort(404);
        }

        $plan->restore();

        return $this->reload($plan);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function planAttributes(array $data, ?Plan $existing = null): array
    {
        $name = (string) $data['name'];
        $slug = filled($data['slug'] ?? null)
            ? Str::slug((string) $data['slug'])
            : Str::slug($name);

        return [
            'name' => $name,
            'slug' => $slug,
            'description' => $data['description'] ?? null,
            'trial_days' => (int) ($data['trial_days'] ?? 0),
            'is_default' => (bool) ($data['is_default'] ?? false),
            'is_active' => (bool) ($data['is_active'] ?? true),
            'is_public' => (bool) ($data['is_public'] ?? true),
            'sort_order' => (int) ($data['sort_order'] ?? 0),
        ];
    }

    private function applyDefaultFlag(Plan $plan, bool $isDefault): void
    {
        if (! $isDefault) {
            return;
        }

        Plan::query()
            ->where('id', '!=', $plan->id)
            ->update(['is_default' => false]);

        if (! $plan->is_default) {
            $plan->is_default = true;
            $plan->save();
        }
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function syncPrices(Plan $plan, array $data): void
    {
        foreach (BillingCycle::cases() as $cycle) {
            $key = $cycle->value.'_amount';
            if (! array_key_exists($key, $data)) {
                continue;
            }

            $plan->prices()->updateOrCreate(
                ['billing_cycle' => $cycle->value],
                [
                    'amount' => $data[$key],
                    'is_active' => true,
                ],
            );
        }
    }

    /**
     * @param  list<array{feature_id: int, value?: int|null}>  $rows
     */
    private function syncFeatures(Plan $plan, array $rows): void
    {
        $payload = [];

        foreach ($rows as $row) {
            $featureId = (int) ($row['feature_id'] ?? 0);
            if ($featureId <= 0) {
                continue;
            }

            $feature = Feature::query()->find($featureId);
            if (! $feature) {
                throw ValidationException::withMessages([
                    'features' => ['One or more selected features are invalid.'],
                ]);
            }

            $value = array_key_exists('value', $row) ? $row['value'] : null;

            if (! $feature->is_quantifiable && $value !== null) {
                throw ValidationException::withMessages([
                    'features' => ["Feature {$feature->key} does not accept a numeric value."],
                ]);
            }

            if ($feature->is_quantifiable && $value !== null && (int) $value < 0) {
                throw ValidationException::withMessages([
                    'features' => ["Feature {$feature->key} must have a non-negative value or be unlimited."],
                ]);
            }

            $payload[$featureId] = ['value' => $feature->is_quantifiable ? $value : null];
        }

        $plan->features()->sync($payload);
    }

    private function reload(Plan $plan): Plan
    {
        return $plan->fresh(['prices', 'features']);
    }
}