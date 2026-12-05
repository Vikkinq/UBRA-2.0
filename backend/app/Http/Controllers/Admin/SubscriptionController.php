<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\SubscriptionResource;
use App\Models\Plan;
use App\Models\Subscription;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubscriptionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->integer('perPage', 15), 1), 100);

        $query = Subscription::query()
            ->with([
                'user:id,user_code,name,email',
                'plan:id,name,slug',
            ])
            ->when($request->filled('search'), function (Builder $query) use ($request) {
                $search = $request->string('search')->toString();
                $query->where(function (Builder $sub) use ($search) {
                    $sub->where('subscription_code', 'ilike', "%{$search}%")
                        ->orWhereHas('user', function (Builder $userQuery) use ($search) {
                            $userQuery->where('name', 'ilike', "%{$search}%")
                                ->orWhere('email', 'ilike', "%{$search}%")
                                ->orWhere('user_code', 'ilike', "%{$search}%");
                        });
                });
            })
            ->when($request->filled('status'), fn (Builder $q) => $q->where('status', $request->string('status')->toString()))
            ->when($request->filled('planId'), fn (Builder $q) => $q->where('plan_id', (int) $request->integer('planId')))
            ->when($request->filled('billingCycle'), fn (Builder $q) => $q->where('billing_cycle', $request->string('billingCycle')->toString()))
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        $paginator = $query->paginate($perPage)->withQueryString();

        $filterPlans = Plan::query()
            ->active()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (Plan $plan) => ['id' => $plan->id, 'name' => $plan->name])
            ->values()
            ->all();

        return response()->json([
            'data' => SubscriptionResource::collection($paginator->items())->resolve(),
            'meta' => [
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'filterPlans' => $filterPlans,
            ],
        ]);
    }

    public function show(Subscription $subscription): JsonResponse
    {
        $subscription->load([
            'user:id,user_code,name,email',
            'plan:id,name,slug',
        ]);

        return response()->json([
            'data' => new SubscriptionResource($subscription),
        ]);
    }
}