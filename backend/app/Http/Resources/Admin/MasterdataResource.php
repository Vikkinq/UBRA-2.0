<?php

namespace App\Http\Resources\Admin;

use App\Models\MdCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Model */
class MasterdataResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $base = [
            'id' => $this->id,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];

        if ($this->resource instanceof MdCompany) {
            return array_merge($base, [
                'name' => $this->name,
                'industry_id' => $this->industry_id,
                'website' => $this->website,
                'logo_url' => $this->logo_url,
                'industry' => $this->whenLoaded('industry', fn () => [
                    'id' => $this->industry?->id,
                    'name' => $this->industry?->name,
                ]),
            ]);
        }

        return array_merge($base, [
            'name' => $this->name,
            'key' => $this->key,
            'sort_order' => (int) $this->sort_order,
            'is_active' => (bool) $this->is_active,
        ]);
    }
}