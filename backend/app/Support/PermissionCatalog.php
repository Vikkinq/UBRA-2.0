<?php

namespace App\Support;

class PermissionCatalog
{
    /**
     * @return array<string, array{label: string, permissions: array<string, string>}>
     */
    public static function groups(): array
    {
        return config('permissions.groups', []);
    }

    /**
     * @return list<string>
     */
    public static function all(): array
    {
        $keys = [];

        foreach (self::groups() as $group) {
            foreach (array_keys($group['permissions'] ?? []) as $permission) {
                $keys[] = $permission;
            }
        }

        return array_values(array_unique($keys));
    }

    /**
     * @return list<string>
     */
    public static function forRole(string $role): array
    {
        $map = config('permissions.role_permissions', []);

        return array_values($map[$role] ?? []);
    }

    /**
     * @return list<string>
     */
    public static function roles(): array
    {
        return array_keys(config('permissions.role_permissions', []));
    }
}
