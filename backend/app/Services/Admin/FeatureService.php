<?php

namespace App\Services\Admin;

use App\Models\Feature;
use Illuminate\Validation\ValidationException;

class FeatureService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Feature
    {
        return Feature::query()->create($this->attributes($data));
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Feature $feature, array $data): Feature
    {
        $feature->fill($this->attributes($data));
        $feature->save();

        return $feature;
    }

    public function delete(Feature $feature): void
    {
        if ($feature->plans()->exists()) {
            throw ValidationException::withMessages([
                'feature' => ['This feature is attached to one or more plans. Deactivate it instead.'],
            ]);
        }

        $feature->delete();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function options(): array
    {
        return Feature::query()
            ->active()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (Feature $feature) => [
                'id' => $feature->id,
                'key' => $feature->key,
                'name' => $feature->name,
                'group' => $feature->group,
                'is_quantifiable' => $feature->is_quantifiable,
                'type' => $feature->type->value,
            ])
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function attributes(array $data): array
    {
        return [
            'key' => strtolower((string) $data['key']),
            'name' => (string) $data['name'],
            'description' => $data['description'] ?? null,
            'type' => (string) $data['type'],
            'is_quantifiable' => (bool) ($data['is_quantifiable'] ?? false),
            'price' => $data['price'] ?? null,
            'group' => $data['group'] ?? null,
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_active' => (bool) ($data['is_active'] ?? true),
        ];
    }
}