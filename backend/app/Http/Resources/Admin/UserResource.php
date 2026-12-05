<?php

namespace App\Http\Resources\Admin;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_code' => $this->user_code,
            'name' => $this->name,
            'username' => $this->username,
            'email' => $this->email,
            'contact' => $this->contact,
            'avatar_url' => $this->avatar_url,
            'status' => $this->status,
            'role' => $this->roles->first()?->name,
            'roles' => $this->roles->pluck('name')->values()->all(),
            'counts' => $this->when(
                $this->applications_count !== null
                    || $this->job_interviews_count !== null
                    || $this->documents_count !== null,
                [
                    'applications' => (int) ($this->applications_count ?? 0),
                    'interviews' => (int) ($this->job_interviews_count ?? 0),
                    'documents' => (int) ($this->documents_count ?? 0),
                ],
            ),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
