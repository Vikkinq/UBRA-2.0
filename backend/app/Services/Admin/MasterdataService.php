<?php

namespace App\Services\Admin;

use App\Models\MdIndustry;
use App\Support\MasterdataRegistry;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class MasterdataService
{
    /**
     * @return array{data: list<Model>, meta: array<string, int|null>}
     */
    public function paginate(string $type, Request $request): array
    {
        $definition = MasterdataRegistry::resolve($type);
        $modelClass = MasterdataRegistry::modelClass($type);
        $perPage = min(max((int) $request->integer('perPage', 15), 1), 100);

        /** @var Builder<Model> $query */
        $query = $modelClass::query();

        if ($type === 'companies') {
            $query->with('industry:id,name');
        }

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function (Builder $sub) use ($definition, $search) {
                foreach ($definition['searchable'] as $column) {
                    $sub->orWhere($column, 'ilike', "%{$search}%");
                }
            });
        }

        if (in_array('is_active', $definition['filters'], true) && $request->filled('status')) {
            $query->where('is_active', $request->string('status')->toString() === 'active');
        }

        if (in_array('industry_id', $definition['filters'], true) && $request->filled('industry_id')) {
            $query->where('industry_id', (int) $request->integer('industry_id'));
        }

        foreach ($definition['default_sort'] as [$column, $direction]) {
            $query->orderBy($column, $direction);
        }

        $paginator = $query->paginate($perPage)->withQueryString();

        return [
            'data' => $paginator->items(),
            'meta' => [
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(string $type, array $data): Model
    {
        $modelClass = MasterdataRegistry::modelClass($type);
        $attributes = MasterdataRegistry::isKeyed($type)
            ? $this->keyedAttributes($data, true)
            : $this->companyAttributes($data);

        return $modelClass::query()->create($attributes);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(string $type, Model $record, array $data): Model
    {
        $attributes = MasterdataRegistry::isKeyed($type)
            ? $this->keyedAttributes($data, false)
            : $this->companyAttributes($data);

        $record->fill($attributes);
        $record->save();

        if ($type === 'companies') {
            $record->load('industry:id,name');
        }

        return $record;
    }

    public function delete(string $type, Model $record): void
    {
        if (MasterdataRegistry::recordInUse($type, $record)) {
            throw ValidationException::withMessages([
                'record' => ['This record is in use. Deactivate it instead of deleting.'],
            ]);
        }

        $record->delete();
    }

    /**
     * @return list<array{id: int, name: string}>
     */
    public function industryOptions(): array
    {
        return MdIndustry::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn ($industry) => ['id' => $industry->id, 'name' => $industry->name])
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function keyedAttributes(array $data, bool $creating): array
    {
        $attributes = [
            'name' => (string) $data['name'],
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_active' => (bool) ($data['is_active'] ?? true),
        ];

        if ($creating) {
            $key = trim((string) ($data['key'] ?? ''));
            $attributes['key'] = $key !== ''
                ? strtolower($key)
                : $this->keyFromName((string) $data['name']);
        }

        return $attributes;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function companyAttributes(array $data): array
    {
        return [
            'name' => (string) $data['name'],
            'industry_id' => $data['industry_id'] ?? null,
            'website' => $data['website'] ?? null,
            'logo_url' => $data['logo_url'] ?? null,
        ];
    }

    private function keyFromName(string $name): string
    {
        $slug = Str::slug($name, '_');

        return $slug !== '' ? $slug : 'item';
    }
}