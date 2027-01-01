<?php

namespace App\Http\Requests\Admin;

use App\Enums\SubscriptionStatus;
use App\Models\User;
use App\Support\BillingCycle;
use App\Support\UserAccountStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Spatie\Permission\Models\Role;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var User $user */
        $user = $this->route('user');

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'username' => ['nullable', 'string', 'max:255', Rule::unique('users', 'username')->ignore($user->id)],
            'contact' => ['nullable', 'string', 'max:50'],
            'role' => ['required', 'string', Rule::exists(Role::class, 'name')],
            'password' => ['nullable', 'string', Password::defaults(), 'confirmed'],
            'status' => ['required', 'string', Rule::in(UserAccountStatus::values())],
            'plan_id' => ['required_with:billing_cycle,period_starts', 'integer', 'exists:plans,id'],
            'billing_cycle' => ['required_with:plan_id,period_starts', 'string', Rule::in(BillingCycle::values())],
            'period_starts' => ['required_with:plan_id,billing_cycle,period_ends', 'date'],
            'period_ends' => ['sometimes', 'required', 'date'],
            'subscription_baseline' => [
                'present_with:plan_id,billing_cycle,period_starts',
                'nullable',
                'array:payment_due,ulid,plan_id,billing_cycle,amount,status,period_starts,billing_anchor_date,period_ends',
                'required_array_keys:ulid,plan_id,billing_cycle,amount,status,period_starts,billing_anchor_date,period_ends',
            ],
            'subscription_baseline.ulid' => ['sometimes', 'string', 'max:26'],
            'subscription_baseline.plan_id' => ['sometimes', 'integer'],
            'subscription_baseline.billing_cycle' => [
                'sometimes',
                'string',
                Rule::in(BillingCycle::values()),
            ],
            'subscription_baseline.amount' => ['sometimes', 'numeric', 'min:0'],
            'subscription_baseline.status' => [
                'sometimes',
                'string',
                Rule::in(SubscriptionStatus::values()),
            ],
            'subscription_baseline.payment_due' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'subscription_baseline.period_starts' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'subscription_baseline.billing_anchor_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'subscription_baseline.period_ends' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
        ];
    }
}
