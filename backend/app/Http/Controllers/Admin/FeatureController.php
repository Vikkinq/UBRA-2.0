<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreFeatureRequest;
use App\Http\Requests\Admin\UpdateFeatureRequest;
use App\Http\Resources\Admin\FeatureResource;
use App\Models\Feature;
use App\Services\Admin\FeatureService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeatureController extends Controller
{
    public function __construct(private readonly FeatureService $features) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->integer('perPage', 15), 1), 100);

        $query = Feature::query()
            ->withCount('plans')
            ->when($request->filled('search'), function (Builder $query) use ($request) {
                $search = $request->string('search')->toString();
                $query->where(function (Builder $sub) use ($search) {
                    $sub->where('name', 'ilike', "%{$search}%")
                        ->orWhere('key', 'ilike', "%{$search}%");
                });
            })
            ->when($request->filled('type'), fn (Builder $q) => $q->where('type', $request->string('type')->toString()))
            ->when($request->filled('quantifiable'), function (Builder $q) use ($request) {
                $q->where('is_quantifiable', $request->string('quantifiable')->toString() === 'yes');
            })
            ->when($request->filled('status'), function (Builder $q) use ($request) {
                $q->where('is_active', $request->string('status')->toString() === 'active');
            })
            ->orderBy('sort_order')
            ->orderBy('name')
            ->orderBy('id');

        $paginator = $query->paginate($perPage)->withQueryString();

        return response()->json([
            'data' => FeatureResource::collection($paginator->items())->resolve(),
            'meta' => [
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
        ]);
    }

    public function show(Feature $feature): JsonResponse
    {
        $feature->loadCount('plans');

        return response()->json([
            'data' => new FeatureResource($feature),
        ]);
    }

    public function store(StoreFeatureRequest $request): JsonResponse
    {
        $feature = $this->features->create($request->validated());

        return response()->json([
            'data' => new FeatureResource($feature),
            'message' => 'Feature created.',
        ], 201);
    }

    public function update(UpdateFeatureRequest $request, Feature $feature): JsonResponse
    {
        $updated = $this->features->update($feature, $request->validated());

        return response()->json([
            'data' => new FeatureResource($updated),
            'message' => 'Feature updated.',
        ]);
    }

    public function destroy(Feature $feature): JsonResponse
    {
        $this->features->delete($feature);

        return response()->json([
            'message' => 'Feature deleted.',
        ]);
    }

    public function options(): JsonResponse
    {
        return response()->json([
            'data' => $this->features->options(),
        ]);
    }
}