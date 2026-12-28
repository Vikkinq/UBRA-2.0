<?php

namespace App\Http\Requests\Admin;

use App\Enums\PaymentMethod;
use App\Support\BillingCycle;
use App\Support\UserAccountStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Spatie\Permission\Models\Role;

class StoreUserRequest extends FormRequest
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
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'username' => ['nullable', 'string', 'max:255', 'unique:users,username'],
            'contact' => ['nullable', 'string', 'max:50'],
            'role' => ['required', 'string', Rule::exists(Role::class, 'name')],
            'password' => ['required', 'string', Password::defaults(), 'confirmed'],
            'status' => ['sometimes', 'string', Rule::in(UserAccountStatus::values())],
            'plan_id' => ['required_if:role,user', 'nullable', 'integer', 'exists:plans,id'],
            'billing_cycle' => ['required_if:role,user', 'nullable', 'string', Rule::in(BillingCycle::values())],
            'period_starts' => ['required_if:role,user', 'nullable', 'date'],
            'record_payment' => ['sometimes', 'boolean'],
            'payment_method' => ['required_if_accepted:record_payment', 'nullable', 'string', Rule::in(PaymentMethod::values())],
            'payment_transaction_no' => ['nullable', 'string', 'max:255'],
            'payment_paid_at' => ['nullable', 'date'],
            'payment_notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
