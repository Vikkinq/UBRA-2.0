<?php

namespace App\Services;

use App\Models\User;

class AuthenticationService
{
    public function currentUserPayload(User $user): array
    {
        return [
            'ulid' => $user->ulid,
            'user_code' => $user->user_code,
            'name' => $user->name,
            'email' => $user->email,
            'roles' => $user->getRoleNames()->values()->all(),
            'permissions' => $user->getAllPermissions()->pluck('name')->values()->all(),
            'redirect_path' => $this->redirectPathFor($user),
            'career_profile' => $user->careerProfile,
            'plan' => $user->isAdmin() ? null : $this->planPayload($user),
        ];
    }

    public function redirectPathFor(User $user): string
    {
        return $user->isAdmin() ? '/admin/dashboard' : '/dashboard';
    }

    /**
     * @return array{name: string, slug: string, is_fallback: bool, subscription: array<string, mixed>|null, features: array<string, int|null>}|null
     */
    private function planPayload(User $user): ?array
    {
        $plan = $user->featurePlan();

        if ($plan === null) {
            return null;
        }

        $subscription = $user->currentSubscription()->with('plan:id,name')->first();

        return [
            'name' => $plan->name,
            'slug' => $plan->slug,
            'is_fallback' => $user->entitledSubscription() === null,
            'subscription' => $subscription === null ? null : [
                'plan_name' => $subscription->plan?->name,
                'status' => $subscription->status->value,
                'billing_cycle' => $subscription->billing_cycle->value,
                'period_ends' => $subscription->period_ends?->toDateString(),
            ],
            'features' => $plan->features
                ->mapWithKeys(fn ($feature) => [
                    $feature->key => $feature->pivot->value === null ? null : (int) $feature->pivot->value,
                ])
                ->all(),
        ];
    }
}
