<?php

namespace App\Services\Admin;

use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class ProrationService
{
    public function __construct(private readonly SubscriptionRenewalService $renewals) {}

    public function issuedRenewalReason(Subscription $subscription): ?string
    {
        $start = $subscription->period_ends?->setTimezone(config('app.timezone'))->toDateString();
        if ($start && $this->renewals->existing($subscription, $start)) {
            return 'The renewal invoice has already been issued. Any upgrade requires staff review.';
        }

        return null;
    }

    /** @return array{reason:string}|array{remaining:int,days:int} */
    public function window(Subscription $subscription, Carbon $effective): array
    {
        if ($reason = $this->renewals->ineligible($subscription)) {
            return ['reason' => $reason];
        }

        $zone = config('app.timezone');
        $start = $subscription->period_starts?->setTimezone($zone)->startOfDay();
        $end = $subscription->period_ends->setTimezone($zone)->startOfDay();
        $today = $effective->copy()->setTimezone($zone)->startOfDay();
        if (! $start || $today->gte($end)) {
            return ['reason' => 'Upgrades require current paid coverage.'];
        }
        if ($today->lt($start)) {
            return ['reason' => 'Wait until the prepaid period begins on '.$start->toDateString().'.'];
        }
        if ($reason = $this->issuedRenewalReason($subscription)) {
            return ['reason' => $reason];
        }

        return ['remaining' => (int) $today->diffInDays($end), 'days' => (int) $start->diffInDays($end)];
    }

    // MECS prepaid delta, rounded once in centavos. The effective day is included.
    public function deltaPlanChange(int $oldCents, int $newCents, int $remaining, int $days): int
    {
        return intdiv(max(0, $newCents - $oldCents) * $remaining + intdiv($days, 2), $days);
    }

    // The caller has locked the subscription and verified the edit baseline.
    public function upgrade(Subscription $subscription, Plan $plan, int $newCents, ?User $actor): Subscription
    {
        $effective = Carbon::now(config('app.timezone'));
        $window = $this->window($subscription, $effective);
        if (isset($window['reason'])) {
            throw ValidationException::withMessages(['plan_id' => $window['reason']]);
        }

        $oldCents = Invoice::toCents($subscription->amount);
        $charge = $this->deltaPlanChange($oldCents, $newCents, $window['remaining'], $window['days']);
        $subscription->planChanges()->create([
            'from_plan_id' => $subscription->plan_id,
            'to_plan_id' => $plan->id,
            'from_billing_cycle' => $subscription->billing_cycle,
            'to_billing_cycle' => $subscription->billing_cycle,
            'from_amount' => $subscription->amount,
            'to_amount' => Invoice::fromCents($newCents),
            'effective_at' => $effective,
            'cycle_starts_on' => $subscription->period_starts->toDateString(),
            'cycle_ends_on' => $subscription->period_ends->toDateString(),
            'proration_amount' => Invoice::fromCents($charge),
            'changed_by' => $actor?->id,
            'reason' => 'Prepaid plan upgrade',
        ]);
        $subscription->update(['plan_id' => $plan->id, 'amount' => Invoice::fromCents($newCents)]);

        return $subscription->refresh()->load(['plan', 'planChanges']);
    }
}
