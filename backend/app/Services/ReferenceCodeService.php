<?php

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class ReferenceCodeService
{
    public function __construct(private readonly SystemSettingService $settings) {}

    public function next(string $entity, string $fallbackPrefix): string
    {
        $scheme = $this->settings->documentSchemeFor($entity);

        $prefix = is_string($scheme['prefix'] ?? null) && $scheme['prefix'] !== ''
            ? $scheme['prefix']
            : $fallbackPrefix;
        $separator = array_key_exists('separator', $scheme ?? []) ? (string) $scheme['separator'] : '-';
        $includeYear = (bool) ($scheme['include_year'] ?? true);
        $padding = max(1, min(12, (int) ($scheme['sequence_padding'] ?? 4)));
        $resetYearly = (bool) ($scheme['reset_yearly'] ?? true);

        $now = Carbon::now(config('app.timezone'));
        $calendarYear = $now->year;
        $counterYear = $resetYearly ? $calendarYear : 0;

        $sequence = DB::transaction(function () use ($entity, $counterYear, $now): int {
            DB::table('reference_code_counters')->insertOrIgnore([
                'entity' => $entity,
                'year' => $counterYear,
                'last_value' => 0,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $counter = DB::table('reference_code_counters')
                ->where('entity', $entity)
                ->where('year', $counterYear)
                ->lockForUpdate()
                ->first();

            $nextValue = $counter->last_value + 1;

            DB::table('reference_code_counters')
                ->where('id', $counter->id)
                ->update([
                    'last_value' => $nextValue,
                    'updated_at' => $now,
                ]);

            return $nextValue;
        });

        $parts = [$prefix];

        if ($includeYear) {
            $parts[] = (string) $calendarYear;
        }

        $parts[] = str_pad((string) $sequence, $padding, '0', STR_PAD_LEFT);

        return implode($separator, $parts);
    }
}
