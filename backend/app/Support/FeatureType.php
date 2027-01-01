<?php

namespace App\Support;

enum FeatureType: string
{
    case Recurring = 'recurring';
    case NonRecurring = 'non_recurring';

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}