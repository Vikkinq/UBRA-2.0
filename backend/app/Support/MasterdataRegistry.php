<?php

namespace App\Support;

use App\Models\CareerExperience;
use App\Models\JobApplication;
use App\Models\JobApplicationHistory;
use App\Models\MdApplicationStatus;
use App\Models\MdCompany;
use App\Models\MdEmploymentType;
use App\Models\MdIndustry;
use App\Models\MdJobSource;
use Illuminate\Database\Eloquent\Model;

class MasterdataRegistry
{
    /**
     * @return list<string>
     */
    public static function types(): array
    {
        return array_keys(self::definitions());
    }

    /**
     * @return array<string, mixed>
     */
    public static function resolve(string $type): array
    {
        $definitions = self::definitions();

        if (! isset($definitions[$type])) {
            abort(404);
        }

        return $definitions[$type];
    }

    public static function isKeyed(string $type): bool
    {
        return $type !== 'companies';
    }

    /**
     * @return class-string<Model>
     */
    public static function modelClass(string $type): string
    {
        $definition = self::resolve($type);

        /** @var class-string<Model> $model */
        $model = $definition['model'];

        return $model;
    }

    public static function table(string $type): string
    {
        $modelClass = self::modelClass($type);

        return (new $modelClass)->getTable();
    }

    public static function recordInUse(string $type, Model $record): bool
    {
        $definition = self::resolve($type);
        $callback = $definition['in_use'];

        return (bool) $callback($record);
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private static function definitions(): array
    {
        return [
            'industries' => [
                'model' => MdIndustry::class,
                'searchable' => ['name', 'key'],
                'filters' => ['is_active'],
                'default_sort' => [
                    ['sort_order', 'asc'],
                    ['name', 'asc'],
                    ['id', 'asc'],
                ],
                'in_use' => fn (MdIndustry $record) => MdCompany::query()
                    ->where('industry_id', $record->id)
                    ->exists(),
            ],
            'companies' => [
                'model' => MdCompany::class,
                'searchable' => ['name'],
                'filters' => ['industry_id'],
                'default_sort' => [
                    ['name', 'asc'],
                    ['id', 'asc'],
                ],
                'in_use' => fn (MdCompany $record) => JobApplication::query()
                    ->where('company_id', $record->id)
                    ->exists(),
            ],
            'employment-types' => [
                'model' => MdEmploymentType::class,
                'searchable' => ['name', 'key'],
                'filters' => ['is_active'],
                'default_sort' => [
                    ['sort_order', 'asc'],
                    ['name', 'asc'],
                    ['id', 'asc'],
                ],
                'in_use' => fn (MdEmploymentType $record) => JobApplication::query()
                    ->where('employment_type_id', $record->id)
                    ->exists()
                    || CareerExperience::query()
                        ->where('employment_type_id', $record->id)
                        ->exists(),
            ],
            'job-sources' => [
                'model' => MdJobSource::class,
                'searchable' => ['name', 'key'],
                'filters' => ['is_active'],
                'default_sort' => [
                    ['sort_order', 'asc'],
                    ['name', 'asc'],
                    ['id', 'asc'],
                ],
                'in_use' => fn (MdJobSource $record) => JobApplication::query()
                    ->where('source_id', $record->id)
                    ->exists(),
            ],
            'application-statuses' => [
                'model' => MdApplicationStatus::class,
                'searchable' => ['name', 'key'],
                'filters' => ['is_active'],
                'default_sort' => [
                    ['sort_order', 'asc'],
                    ['name', 'asc'],
                    ['id', 'asc'],
                ],
                'in_use' => fn (MdApplicationStatus $record) => JobApplication::query()
                    ->where('status_id', $record->id)
                    ->exists()
                    || JobApplicationHistory::query()
                        ->where(function ($query) use ($record) {
                            $query->where('from_status_id', $record->id)
                                ->orWhere('to_status_id', $record->id);
                        })
                        ->exists(),
            ],
        ];
    }
}