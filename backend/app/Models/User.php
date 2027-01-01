<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Models\Concerns\HasPublicUlid;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Enums\SubscriptionStatus;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

#[Fillable(['name', 'email', 'password', 'username', 'contact', 'status'])]
class User extends Authenticatable
{
    public const AVATAR_DISK = 'public';

    private ?Plan $resolvedFeaturePlan = null;

    private bool $featurePlanResolved = false;

    /** Spatie roles/permissions are stored on the web guard (not sanctum). */
    protected $guard_name = 'web';

    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasPublicUlid, HasRoles, Notifiable, SoftDeletes;

    /**
     * @var list<string>
     */
    protected $hidden = [
        'id',
        'password',
        'remember_token',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'avatar_path',
        'google_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    protected $appends = ['avatar_url'];

    protected function avatarUrl(): Attribute
    {
        return Attribute::get(fn (): ?string => $this->avatar_path
            ? Storage::disk(self::AVATAR_DISK)->url($this->avatar_path)
            : null
        );
    }

    public function isAdmin(): bool
    {
        return $this->hasAnyRole(['super_admin', 'admin']);
    }

    public function isSuspended(): bool
    {
        return $this->status === 'suspended';
    }

    public function careerProfile()
    {
        return $this->hasOne(CareerProfile::class);
    }

    public function jobApplications()
    {
        return $this->hasMany(JobApplication::class);
    }

    public function jobInterviews(): HasMany
    {
        return $this->hasMany(JobInterview::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(Document::class);
    }

    /**
     * @return HasMany<Subscription, $this>
     */
    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    /**
     * @return HasOne<Subscription, $this>
     */
    public function activeSubscription(): HasOne
    {
        return $this->hasOne(Subscription::class)
            ->where('status', SubscriptionStatus::Active)
            ->latestOfMany();
    }

    /**
     * The subscription the user is on right now, including one still waiting for payment.
     *
     * @return HasOne<Subscription, $this>
     */
    public function currentSubscription(): HasOne
    {
        return $this->hasOne(Subscription::class)
            ->whereIn('status', [
                SubscriptionStatus::Pending,
                SubscriptionStatus::Active,
                SubscriptionStatus::Suspended,
            ])
            ->latestOfMany();
    }

    /**
     * @return HasMany<Invoice, $this>
     */
    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    /**
     * Active subscription whose period has not ended. Used for feature access.
     */
    public function entitledSubscription(): ?Subscription
    {
        $subscription = $this->activeSubscription;

        if ($subscription === null) {
            return null;
        }

        $now = now(config('app.timezone'));
        // Early renewals retain existing access. Only a scheduled initial period delays access.
        if ($subscription->period_starts?->gt($now) && $subscription->planChanges()
            ->where('reason', SubscriptionPlanChange::REQUESTED_START)
            ->where('effective_at', $subscription->period_starts)->exists()) {
            return null;
        }

        if ($subscription->period_ends !== null && $subscription->period_ends->lte($now)) {
            return null;
        }

        return $subscription;
    }

    /**
     * Plan whose features apply to this user: the entitled subscription's plan,
     * or the default plan while there is none (e.g. a paid plan still pending payment).
     */
    public function featurePlan(): ?Plan
    {
        if ($this->featurePlanResolved) {
            return $this->resolvedFeaturePlan;
        }

        $plan = $this->entitledSubscription()?->plan
            ?? Plan::query()->active()->where('is_default', true)->first();

        $plan?->loadMissing(['features' => fn ($query) => $query->where('is_active', true)]);

        $this->resolvedFeaturePlan = $plan;
        $this->featurePlanResolved = true;

        return $plan;
    }

    public function hasFeature(string $key): bool
    {
        return $this->featurePlan()?->features->contains('key', $key) ?? false;
    }

    /**
     * Limit for a quantifiable feature: null means unlimited, 0 means no access.
     */
    public function featureLimit(string $key): ?int
    {
        $feature = $this->featurePlan()?->features->firstWhere('key', $key);

        if ($feature === null) {
            return 0;
        }

        return $feature->pivot->value === null ? null : (int) $feature->pivot->value;
    }

    /**
     * @param  mixed  $value
     * @param  string|null  $field
     */
    public function resolveRouteBinding($value, $field = null): ?self
    {
        $field = $field ?: $this->getRouteKeyName();

        return static::withTrashed()->where($field, $value)->firstOrFail();
    }
}
