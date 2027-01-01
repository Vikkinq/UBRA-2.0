<?php

namespace App\Support;

class SystemRoles
{
    /**
     * @return list<string>
     */
    public static function names(): array
    {
        return PermissionCatalog::roles();
    }

    public static function isSystem(string $name): bool
    {
        return in_array($name, self::names(), true);
    }

    public static function nameIsLocked(string $name): bool
    {
        return self::isSystem($name);
    }

    public static function permissionsAreLocked(string $name): bool
    {
        return $name === 'super_admin';
    }

    public static function isProtectedFromDeletion(string $name): bool
    {
        return self::isSystem($name);
    }
}
