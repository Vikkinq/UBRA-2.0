<?php

namespace App\Enums;

enum InvoiceType: string
{
    case Initial = 'initial';
    case Renewal = 'renewal';
    case Proration = 'proration';
    case OneTime = 'one_time';

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
