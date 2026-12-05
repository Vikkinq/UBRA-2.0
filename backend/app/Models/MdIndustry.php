<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MdIndustry extends Model
{
    protected $fillable = ['name', 'key', 'sort_order', 'is_active'];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function companies()
    {
        return $this->hasMany(MdCompany::class, 'industry_id');
    }
}