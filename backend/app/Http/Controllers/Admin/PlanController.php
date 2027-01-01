<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StorePlanRequest;
use App\Http\Requests\Admin\UpdatePlanRequest;
use App\Http\Resources\Admin\PlanResource;
use App\Models\Plan;
use App\Services\Admin\PlanService;
use App\Services\Admin\SubscriptionService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlanController extends Controller
{
    public function __construct(
        private readonly PlanService $plans,
        private readonly SubscriptionService $subscriptions,
    ) {}

    public function subscriptionOptions(): JsonResponse
    {
        return response()->json([
            'data' => $this->subscriptions->subscriptionPlanOptions(),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $trashed = $request->string('trashed')->toString();

        $query = Plan::query()
            ->with(['prices', 'features'])
            ->when($trashed === 'only', fn (Builder $q) => $q->onlyTrashed())
            ->when($request->filled('search'), function (Builder $query) use ($request) {
                $search = $request->string('search')->toString();
                $query->where(function (Builder $sub) use ($search) {
                    $sub->where('name', 'ilike', "%{$search}%")
                        ->orWhere('plan_code', 'ilike', "%{$search}%")
                        ->orWhere('slug', 'ilike', "%{$search}%");
                });
            })
            ->when($request->filled('status'), function (Builder $query) use ($request) {
                $active = $request->string('status')->toString() === 'active';
                $query->where('is_active', $active);
            })
            ->when($request->filled('visibility'), function (Builder $query) use ($request) {
                $public = $request->string('visibility')->toString() === 'public';
                $query->where('is_public', $public);
            })
            ->orderBy('sort_order')
            ->orderBy('name')
            ->orderBy('id');

        $items = $query->get();

        return response()->json([
            'data' => PlanResource::collection($items)->resolve(),
            'meta' => [
                'total' => $items->count(),
            ],
        ]);
    }

    public function show(Plan $plan): JsonResponse
    {
        $plan->load(['prices', 'features']);

        return response()->json([
            'data' => new PlanResource($plan),
        ]);
    }

    public function store(StorePlanRequest $request): JsonResponse
    {
        $plan = $this->plans->create($request->validated());

        return response()->json([
            'data' => new PlanResource($plan),
            'message' => 'Plan created.',
        ], 201);
    }

    public function update(UpdatePlanRequest $request, Plan $plan): JsonResponse
    {
        $updated = $this->plans->update($plan, $request->validated());

        return response()->json([
            'data' => new PlanResource($updated),
            'message' => 'Plan updated.',
        ]);
    }

    public function destroy(Plan $plan): JsonResponse
    {
        $this->plans->softDelete($plan);

        return response()->json([
            'message' => 'Plan deleted.',
        ]);
    }

    public function restore(Plan $plan): JsonResponse
    {
        $plan = $this->plans->restore($plan);

        return response()->json([
            'data' => new PlanResource($plan),
            'message' => 'Plan restored.',
        ]);
    }
}