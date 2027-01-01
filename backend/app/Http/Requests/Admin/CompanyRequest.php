<?php

namespace App\Http\Requests\Admin;

use App\Support\MasterdataRegistry;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CompanyRequest extends FormRequest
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
        $type = (string) $this->route('type');

        if ($type !== 'companies') {
            abort(404);
        }

        MasterdataRegistry::resolve($type);

        $table = MasterdataRegistry::table($type);
        $id = $this->route('id');

        return [
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique($table, 'name')->ignore($id),
            ],
            'industry_id' => ['nullable', 'integer', 'exists:md_industries,id'],
            'website' => ['nullable', 'string', 'max:255', 'url'],
            'logo_url' => ['nullable', 'string', 'max:255', 'url'],
        ];
    }
}