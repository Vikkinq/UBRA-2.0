<?php

namespace App\Support;

class UserAccountStatus
{
    public const Active = 'active';

    public const Suspended = 'suspended';

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return [self::Active, self::Suspended];
    }
}
