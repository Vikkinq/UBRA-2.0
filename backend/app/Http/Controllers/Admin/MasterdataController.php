<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CompanyRequest;
use App\Http\Requests\Admin\KeyedMasterdataRequest;
use App\Http\Resources\Admin\MasterdataResource;
use App\Services\Admin\MasterdataService;
use App\Support\MasterdataRegistry;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MasterdataController extends Controller
{
    public function __construct(private readonly MasterdataService $masterdata) {}

    public function index(Request $request, string $type): JsonResponse
    {
        MasterdataRegistry::resolve($type);

        $result = $this->masterdata->paginate($type, $request);

        return response()->json([
            'data' => MasterdataResource::collection($result['data'])->resolve(),
            'meta' => $result['meta'],
        ]);
    }

    public function store(Request $request, string $type): JsonResponse
    {
        MasterdataRegistry::resolve($type);
        $validated = $this->validatedPayload($request, $type);
        $record = $this->masterdata->create($type, $validated);

        if ($type === 'companies') {
            $record->load('industry:id,name');
        }

        return response()->json([
            'data' => new MasterdataResource($record),
            'message' => 'Record created.',
        ], 201);
    }

    public function update(Request $request, string $type, int $id): JsonResponse
    {
        MasterdataRegistry::resolve($type);
        $record = $this->findRecord($type, $id);
        $validated = $this->validatedPayload($request, $type, true);
        $updated = $this->masterdata->update($type, $record, $validated);

        return response()->json([
            'data' => new MasterdataResource($updated),
            'message' => 'Record updated.',
        ]);
    }

    public function destroy(string $type, int $id): JsonResponse
    {
        MasterdataRegistry::resolve($type);
        $record = $this->findRecord($type, $id);
        $this->masterdata->delete($type, $record);

        return response()->json([
            'message' => 'Record deleted.',
        ]);
    }

    public function industryOptions(): JsonResponse
    {
        return response()->json([
            'data' => $this->masterdata->industryOptions(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validatedPayload(Request $request, string $type, bool $isUpdate = false): array
    {
        /** @var FormRequest $formRequest */
        $formRequest = $type === 'companies'
            ? CompanyRequest::createFrom($request)
            : KeyedMasterdataRequest::createFrom($request);

        $formRequest->setContainer(app());
        $formRequest->setRedirector(app('redirect'));
        $formRequest->setRouteResolver($request->getRouteResolver());
        $formRequest->setUserResolver($request->getUserResolver());

        if ($isUpdate) {
            $formRequest->setMethod('PUT');
        }

        $formRequest->validateResolved();

        return $formRequest->validated();
    }

    private function findRecord(string $type, int $id): Model
    {
        $modelClass = MasterdataRegistry::modelClass($type);

        return $modelClass::query()->findOrFail($id);
    }
}