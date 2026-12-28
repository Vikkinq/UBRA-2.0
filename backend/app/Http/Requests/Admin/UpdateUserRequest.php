<?php

namespace App\Http\Requests\Admin;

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
            'plan_id' => ['required_if:role,user', 'nullable', 'integer', 'exists:plans,id'],
            'billing_cycle' => ['required_if:role,user', 'nullable', 'string', Rule::in(BillingCycle::values())],
            'period_starts' => ['required_if:role,user', 'nullable', 'date'],
        ];
    }
}
