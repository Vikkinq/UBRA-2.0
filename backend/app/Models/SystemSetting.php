<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    protected $fillable = [
        'category',
        'name',
        'value',
        'type',
        'description',
    ];
}