<?php

namespace App\Services\Admin;

use App\Support\PermissionCatalog;
use App\Support\SystemRoles;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Models\Role;

class RoleService
{
    /**
     * @param  array{name: string, permissions?: list<string>}  $data
     */
    public function create(array $data): Role
    {
        $permissions = $this->normalizePermissions($data['permissions'] ?? []);

        return DB::transaction(function () use ($data, $permissions) {
            $role = Role::query()->create([
                'name' => $data['name'],
                'guard_name' => 'web',
            ]);

            $role->syncPermissions($permissions);

            return $role->load('permissions');
        });
    }

    /**
     * @param  array{name?: string, permissions?: list<string>}  $data
     */
    public function update(Role $role, array $data): Role
    {
        if (SystemRoles::nameIsLocked($role->name) && array_key_exists('name', $data) && $data['name'] !== $role->name) {
            throw ValidationException::withMessages([
                'name' => ['This system role name cannot be changed.'],
            ]);
        }

        if (SystemRoles::permissionsAreLocked($role->name) && array_key_exists('permissions', $data)) {
            throw ValidationException::withMessages([
                'permissions' => ['Super admin permissions cannot be changed.'],
            ]);
        }

        $permissions = array_key_exists('permissions', $data)
            ? $this->normalizePermissions($data['permissions'] ?? [])
            : null;

        return DB::transaction(function () use ($role, $data, $permissions) {
            if (! SystemRoles::nameIsLocked($role->name) && ! empty($data['name'])) {
                $role->name = $data['name'];
                $role->save();
            }

            if ($permissions !== null) {
                $role->syncPermissions($permissions);
            }

            return $role->load('permissions');
        });
    }

    public function delete(Role $role): void
    {
        if (SystemRoles::isProtectedFromDeletion($role->name)) {
            throw ValidationException::withMessages([
                'role' => ['System roles cannot be deleted.'],
            ]);
        }

        if ($role->users()->exists()) {
            throw ValidationException::withMessages([
                'role' => ['Remove this role from all users before deleting it.'],
            ]);
        }

        $role->delete();
    }

    /**
     * @return array<int, array{id: int, name: string}>
     */
    public function options(): array
    {
        return Role::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (Role $role) => ['id' => $role->id, 'name' => $role->name])
            ->values()
            ->all();
    }

    /**
     * @param  list<string>  $permissions
     * @return list<string>
     */
    private function normalizePermissions(array $permissions): array
    {
        $allowed = PermissionCatalog::all();

        return array_values(array_unique(array_intersect($permissions, $allowed)));
    }
}
