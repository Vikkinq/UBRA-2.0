<?php

namespace App\Models;

use App\Enums\SubscriptionStatus;
use App\Models\Concerns\HasPublicUlid;
use App\Support\BillingCycle;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Subscription extends Model
{
    use HasPublicUlid;

    /**
     * @var list<string>
     */
    protected $hidden = [
        'id',
        'user_id',
        'plan_id',
    ];

    protected $fillable = [
        'subscription_code',
        'user_id',
        'plan_id',
        'billing_cycle',
        'amount',
        'status',
        'trial_ends_at',
        'period_starts',
        'billing_anchor_date',
        'period_ends',
        'cancelled_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'billing_cycle' => BillingCycle::class,
            'amount' => 'decimal:2',
            'status' => SubscriptionStatus::class,
            'trial_ends_at' => 'datetime',
            'period_starts' => 'datetime',
            'billing_anchor_date' => 'date',
            'period_ends' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Plan, $this>
     */
    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    /**
     * @return HasMany<SubscriptionPlanChange, $this>
     */
    public function planChanges(): HasMany
    {
        return $this->hasMany(SubscriptionPlanChange::class);
    }

    /**
     * @return HasMany<Invoice, $this>
     */
    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }
}
