<?php

namespace App\Http\Requests\Admin;

use App\Models\Plan;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePlanRequest extends FormRequest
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
        /** @var Plan|null $plan */
        $plan = $this->route('plan');

        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('plans', 'slug')->ignore($plan?->id),
            ],
            'description' => ['nullable', 'string'],
            'trial_days' => ['sometimes', 'integer', 'min:0', 'max:3650'],
            'is_default' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'is_public' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'monthly_amount' => ['required', 'numeric', 'min:0'],
            'yearly_amount' => ['required', 'numeric', 'min:0'],
            'features' => ['sometimes', 'array'],
            'features.*.feature_id' => ['required', 'integer', Rule::exists('features', 'id')],
            'features.*.value' => ['nullable', 'integer', 'min:0'],
        ];
    }
}