<?php

namespace App\Models;

use App\Models\Concerns\BelongsToAuthenticatedUser;
use App\Models\Concerns\HasPublicUlid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Document extends Model
{
    use BelongsToAuthenticatedUser, HasPublicUlid;

    /**
     * @var list<string>
     */
    protected $hidden = [
        'id',
        'user_id',
        'job_application_id',
    ];

    protected $fillable = [
        'user_id',
        'job_application_id',
        'type',
        'file_name',
        'file_path',
        'file_size',
        'mime_type',
    ];

    public function jobApplication(): BelongsTo
    {
        return $this->belongsTo(JobApplication::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
