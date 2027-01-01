<?php

namespace App\Services;

use App\Models\SystemSetting;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class SystemSettingService
{
    private const CACHE_KEY = 'system_settings.all';

    /**
     * @return Collection<int, SystemSetting>
     */
    public function all(): Collection
    {
        /** @var list<array<string, mixed>> $attributes */
        $attributes = Cache::remember(self::CACHE_KEY, 3600, function (): array {
            return SystemSetting::query()
                ->orderBy('category')
                ->orderBy('name')
                ->get()
                ->map(fn (SystemSetting $setting): array => $setting->getAttributes())
                ->all();
        });

        return SystemSetting::hydrate($attributes);
    }

    public function forgetCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    public function value(string $name, mixed $default = null): mixed
    {
        $setting = $this->all()->firstWhere('name', $name);

        if ($setting === null) {
            return $default;
        }

        return $this->castStoredValue($setting->type, $setting->value) ?? $default;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function documentSchemeFor(string $entity): ?array
    {
        $scheme = $this->value('doc_no.'.$entity);

        return is_array($scheme) ? $scheme : null;
    }

    /**
     * @param  list<array{id: int, value: string|null}>  $items
     */
    public function bulkUpdate(array $items): void
    {
        DB::transaction(function () use ($items): void {
            foreach ($items as $item) {
                $setting = SystemSetting::query()->findOrFail($item['id']);
                $raw = $item['value'];

                if ($setting->type === 'json') {
                    $decoded = $raw === null || $raw === '' ? null : json_decode($raw, true);
                    if (! is_array($decoded) && $raw !== null && $raw !== '') {
                        throw new \InvalidArgumentException("Setting [{$setting->name}] expects valid JSON.");
                    }
                }

                $setting->update(['value' => $raw]);
            }
        });

        $this->forgetCache();
    }

    public function castStoredValue(string $type, ?string $value): mixed
    {
        if ($value === null || $value === '') {
            return null;
        }

        return match ($type) {
            'json' => json_decode($value, true),
            'boolean' => filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? false,
            'integer' => (int) $value,
            default => $value,
        };
    }
}