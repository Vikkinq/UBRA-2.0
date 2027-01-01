<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BulkUpdateSystemSettingsRequest;
use App\Http\Resources\Admin\SystemSettingResource;
use App\Services\SystemSettingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SystemSettingController extends Controller
{
    public function __construct(private readonly SystemSettingService $settings) {}

    public function index(Request $request): JsonResponse
    {
        $category = $request->string('category')->toString();

        $query = $this->settings->all();

        if ($category !== '') {
            $query = $query->where('category', $category);
        }

        return response()->json([
            'data' => SystemSettingResource::collection($query->values())->resolve(),
        ]);
    }

    public function bulkUpdate(BulkUpdateSystemSettingsRequest $request): JsonResponse
    {
        /** @var list<array{id: int, value: string|null}> $items */
        $items = $request->validated('settings');

        $this->settings->bulkUpdate($items);

        $ids = array_column($items, 'id');
        $updated = $this->settings->all()->whereIn('id', $ids)->values();

        return response()->json([
            'data' => SystemSettingResource::collection($updated)->resolve(),
            'message' => 'Settings saved.',
        ]);
    }
}