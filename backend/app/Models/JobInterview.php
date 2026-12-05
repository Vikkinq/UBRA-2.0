<?php

namespace App\Models;

use App\Models\Concerns\BelongsToAuthenticatedUser;
use App\Models\Concerns\HasPublicUlid;
use App\Models\Scopes\OwnedJobInterviewScope;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JobInterview extends Model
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
        'interview_type',
        'round_name',
        'scheduled_at',
        'duration',
        'location',
        'meeting_url',
        'interviewer_name',
        'notes',
        'outcome',
    ];

    protected function casts(): array
    {
        return [
            'scheduled_at' => 'datetime',
            'duration' => 'integer',
        ];
    }

    public function jobApplication(): BelongsTo
    {
        return $this->belongsTo(JobApplication::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    protected static function booted(): void
    {
        static::addGlobalScope(new OwnedJobInterviewScope);
    }
}
