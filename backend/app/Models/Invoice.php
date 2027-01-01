<?php

namespace App\Models;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Models\Concerns\HasPublicUlid;
use App\Support\BillingCycle;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Invoice extends Model
{
    use HasPublicUlid;

    /**
     * @var list<string>
     */
    protected $hidden = [
        'id',
        'user_id',
        'subscription_id',
        'plan_id',
        'recorded_by',
    ];

    protected $fillable = [
        'invoice_code',
        'user_id',
        'subscription_id',
        'plan_id',
        'type',
        'billing_cycle',
        'period_starts',
        'period_ends',
        'subtotal',
        'discount',
        'tax',
        'total',
        'amount_paid',
        'status',
        'issued_at',
        'due_at',
        'paid_at',
        'cancelled_at',
        'recorded_by',
        'notes',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => InvoiceType::class,
            'billing_cycle' => BillingCycle::class,
            'status' => InvoiceStatus::class,
            'subtotal' => 'decimal:2',
            'discount' => 'decimal:2',
            'tax' => 'decimal:2',
            'total' => 'decimal:2',
            'amount_paid' => 'decimal:2',
            'period_starts' => 'datetime',
            'period_ends' => 'datetime',
            'issued_at' => 'datetime',
            'due_at' => 'datetime',
            'paid_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    public static function toCents(string|int|float|null $amount): int
    {
        return (int) round(((float) $amount) * 100);
    }

    public static function fromCents(int $cents): string
    {
        return number_format($cents / 100, 2, '.', '');
    }

    public function balanceInCents(): int
    {
        return self::toCents($this->total) - self::toCents($this->amount_paid);
    }

    /**
     * Remaining amount due, as a 2-decimal string.
     */
    public function balance(): string
    {
        return self::fromCents($this->balanceInCents());
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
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
    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class)->withTrashed();
    }

    public function adjustments(): HasMany
    {
        return $this->hasMany(SubscriptionPlanChange::class)->orderBy('id');
    }

    public function recurringCents(): int
    {
        return self::toCents($this->subtotal) - $this->adjustments->sum(
            fn (SubscriptionPlanChange $change) => self::toCents($change->proration_amount)
        );
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function recordedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by')->withTrashed();
    }
}
