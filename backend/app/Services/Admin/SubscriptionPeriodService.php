<?php

namespace App\Services\Admin;

use App\Support\BillingCycle;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;

class SubscriptionPeriodService
{
    public function calculatePeriodEnd(
        CarbonInterface $periodStart,
        BillingCycle $billingCycle,
        CarbonInterface $billingAnchorDate,
    ): Carbon {
        $start = Carbon::instance($periodStart)->startOfDay();
        $anchor = Carbon::instance($billingAnchorDate)->startOfDay();

        $nextPeriodStart = $billingCycle === BillingCycle::Monthly
            ? $start->copy()->startOfMonth()->addMonthNoOverflow()
            : $start->copy()->startOfYear()->addYearNoOverflow()->month($anchor->month);

        $nextPeriodStart->day(min($anchor->day, $nextPeriodStart->daysInMonth));

        return $nextPeriodStart->startOfDay();
    }
}
