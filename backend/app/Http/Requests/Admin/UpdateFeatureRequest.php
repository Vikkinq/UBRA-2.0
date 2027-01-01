<?php

namespace App\Http\Requests\Admin;

use App\Models\Feature;
use App\Support\FeatureType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateFeatureRequest extends FormRequest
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
        /** @var Feature|null $feature */
        $feature = $this->route('feature');

        return [
            'key' => [
                'required',
                'string',
                'max:128',
                'regex:/^[a-z][a-z0-9_.]*$/',
                Rule::unique('features', 'key')->ignore($feature?->id),
            ],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'type' => ['required', 'string', Rule::in(FeatureType::values())],
            'is_quantifiable' => ['sometimes', 'boolean'],
            'price' => ['nullable', 'numeric', 'min:0'],
            'group' => ['nullable', 'string', 'max:128'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}