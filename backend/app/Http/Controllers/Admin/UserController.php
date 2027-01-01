<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Http\Resources\Admin\UserResource;
use App\Models\User;
use App\Services\Admin\ProrationService;
use App\Services\Admin\UserService;
use App\Support\UserAccountStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function __construct(private readonly UserService $users) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->integer('perPage', 15), 1), 100);
        $trashed = $request->string('trashed')->toString();

        $query = User::query()
            ->with('roles')
            ->when($trashed === 'only', fn (Builder $q) => $q->onlyTrashed())
            ->when($request->filled('search'), function (Builder $query) use ($request) {
                $search = $request->string('search')->toString();

                $query->where(function (Builder $sub) use ($search) {
                    $sub->where('name', 'ilike', "%{$search}%")
                        ->orWhere('email', 'ilike', "%{$search}%")
                        ->orWhere('username', 'ilike', "%{$search}%")
                        ->orWhere('user_code', 'ilike', "%{$search}%");
                });
            })
            ->when($request->filled('role'), function (Builder $query) use ($request) {
                $role = $request->string('role')->toString();
                $query->whereHas('roles', fn (Builder $roles) => $roles->where('name', $role));
            })
            ->when($request->filled('status'), function (Builder $query) use ($request) {
                $query->where('status', $request->string('status')->toString());
            })
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        $paginator = $query->paginate($perPage)->withQueryString();

        return response()->json([
            'data' => UserResource::collection($paginator->items())->resolve(),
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

    public function show(User $user, ProrationService $proration): JsonResponse
    {
        $user->load(['roles', 'currentSubscription.plan']);
        $user->loadCount(['jobApplications', 'jobInterviews', 'documents']);

        return response()->json([
            'data' => new UserResource($user),
            'upgrade_window' => $user->currentSubscription
                ? $proration->window($user->currentSubscription, now(config('app.timezone')))
                : null,
        ]);
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        $user = $this->users->create($request->validated(), $request->user());

        return response()->json([
            'data' => new UserResource($user),
            'message' => 'User created.',
        ], 201);
    }

    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        $updated = $this->users->update($user, $request->user(), $request->validated());

        return response()->json([
            'data' => new UserResource($updated),
            'message' => 'User updated.',
        ]);
    }

    public function updateStatus(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(UserAccountStatus::values())],
        ]);

        $updated = $this->users->updateStatus($user, $request->user(), $validated['status']);

        return response()->json([
            'data' => new UserResource($updated),
            'message' => 'User status updated.',
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        $this->users->softDelete($user, $request->user());

        return response()->json([
            'message' => 'User deleted.',
        ]);
    }

    public function restore(User $user): JsonResponse
    {
        $restored = $this->users->restore($user);

        return response()->json([
            'data' => new UserResource($restored),
            'message' => 'User restored.',
        ]);
    }

    public function forceDestroy(User $user): JsonResponse
    {
        $this->users->forceDelete($user);

        return response()->json([
            'message' => 'User permanently deleted.',
        ]);
    }
}
