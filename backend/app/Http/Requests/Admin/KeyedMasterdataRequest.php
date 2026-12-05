<?php

namespace App\Http\Requests\Admin;

use App\Support\MasterdataRegistry;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class KeyedMasterdataRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $type = (string) $this->route('type');

        if (! MasterdataRegistry::isKeyed($type)) {
            abort(404);
        }

        if ($this->isMethod('POST') && ! $this->filled('key') && $this->filled('name')) {
            $this->merge([
                'key' => str_replace('-', '_', \Illuminate\Support\Str::slug((string) $this->input('name'), '_')),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $type = (string) $this->route('type');
        MasterdataRegistry::resolve($type);

        if (! MasterdataRegistry::isKeyed($type)) {
            abort(404);
        }

        $table = MasterdataRegistry::table($type);
        $id = $this->route('id');
        $isUpdate = $id !== null;

        $nameRule = [
            'required',
            'string',
            'max:255',
            Rule::unique($table, 'name')->ignore($id),
        ];

        if ($isUpdate) {
            return [
                'name' => $nameRule,
                'key' => ['prohibited'],
                'sort_order' => ['sometimes', 'integer', 'min:0'],
                'is_active' => ['sometimes', 'boolean'],
            ];
        }

        return [
            'name' => $nameRule,
            'key' => [
                'nullable',
                'string',
                'max:128',
                'regex:/^[a-z][a-z0-9_]*$/',
                Rule::unique($table, 'key'),
            ],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'key.regex' => 'Use lowercase letters, numbers, and underscores (e.g. full_time).',
        ];
    }
}