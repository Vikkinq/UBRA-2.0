<?php

namespace App\Http\Resources\Admin;

use App\Support\SystemRoles;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Spatie\Permission\Models\Role;

/** @mixin Role */
class RoleResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'permissions' => $this->whenLoaded(
                'permissions',
                fn () => $this->permissions->pluck('name')->sort()->values()->all(),
                [],
            ),
            'usersCount' => (int) ($this->users_count ?? 0),
            'isSystem' => SystemRoles::isSystem($this->name),
            'nameLocked' => SystemRoles::nameIsLocked($this->name),
            'permissionsLocked' => SystemRoles::permissionsAreLocked($this->name),
            'createdAt' => $this->created_at?->toIso8601String(),
            'updatedAt' => $this->updated_at?->toIso8601String(),
        ];
    }
}
