<?php

namespace App\Http\Resources\Admin;

use App\Models\SystemSetting;
use App\Services\SystemSettingService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin SystemSetting */
class SystemSettingResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var SystemSettingService $settings */
        $settings = app(SystemSettingService::class);

        return [
            'id' => $this->id,
            'category' => $this->category,
            'name' => $this->name,
            'value' => $settings->castStoredValue($this->type, $this->value),
            'type' => $this->type,
            'description' => $this->description,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}