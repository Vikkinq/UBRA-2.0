<?php

namespace App\Models;

use App\Support\BillingCycle;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubscriptionPlanChange extends Model
{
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
            'effective_at' => 'datetime',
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