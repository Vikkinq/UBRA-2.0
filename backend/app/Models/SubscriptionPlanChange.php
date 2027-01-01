<?php

namespace App\Models;

use App\Support\BillingCycle;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubscriptionPlanChange extends Model
{
    public const REQUESTED_START = 'Initial subscription with requested start';

    protected $fillable = [
        'subscription_id',
        'from_plan_id',
        'to_plan_id',
        'from_billing_cycle',
        'to_billing_cycle',
        'from_amount',
        'to_amount',
        'changed_by',
        'reason',
        'effective_at',
        'cycle_starts_on',
        'cycle_ends_on',
        'proration_amount',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'from_billing_cycle' => BillingCycle::class,
            'to_billing_cycle' => BillingCycle::class,
            'from_amount' => 'decimal:2',
            'to_amount' => 'decimal:2',
            'cycle_starts_on' => 'date',
            'cycle_ends_on' => 'date',
            'proration_amount' => 'decimal:2',
            'effective_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::updating(function (self $change): void {
            if ($change->getRawOriginal('invoice_id') !== null && $change->isDirty([
                'invoice_id', 'subscription_id', 'proration_amount', 'cycle_starts_on', 'cycle_ends_on',
                'from_plan_id', 'to_plan_id', 'from_amount', 'to_amount', 'effective_at',
                'from_billing_cycle', 'to_billing_cycle',
            ])) {
                throw new \LogicException('Invoiced adjustments cannot be changed.');
            }
        });
    }

    public function adjustmentLine(): array
    {
        return [
            'effective_on' => $this->effective_at->toDateString(),
            'from_amount' => $this->from_amount,
            'to_amount' => $this->to_amount,
            'amount' => $this->proration_amount,
        ];
    }

    /**
     * @return BelongsTo<Subscription, $this>
     */
    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }

    /**
     * @return BelongsTo<Plan, $this>
     */
    public function fromPlan(): BelongsTo
    {
        return $this->belongsTo(Plan::class, 'from_plan_id');
    }

    /**
     * @return BelongsTo<Plan, $this>
     */
    public function toPlan(): BelongsTo
    {
        return $this->belongsTo(Plan::class, 'to_plan_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
