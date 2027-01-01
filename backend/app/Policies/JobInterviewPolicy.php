<?php

namespace App\Policies;

use App\Models\JobApplication;
use App\Models\JobInterview;
use App\Models\User;
use App\Policies\Concerns\AuthorizesUserOwnership;

class JobInterviewPolicy
{
    use AuthorizesUserOwnership;

    public function view(User $user, JobInterview $jobInterview): bool
    {
        return $this->userOwns($user, $jobInterview)
            && $this->jobApplicationBelongsToUser($user, $jobInterview);
    }

    public function update(User $user, JobInterview $jobInterview): bool
    {
        return $this->userOwns($user, $jobInterview)
            && $this->jobApplicationBelongsToUser($user, $jobInterview);
    }

    public function delete(User $user, JobInterview $jobInterview): bool
    {
        return $this->userOwns($user, $jobInterview)
            && $this->jobApplicationBelongsToUser($user, $jobInterview);
    }

    protected function jobApplicationBelongsToUser(User $user, JobInterview $jobInterview): bool
    {
        if ($jobInterview->relationLoaded('jobApplication')) {
            return (int) $jobInterview->jobApplication->user_id === (int) $user->id;
        }

        return JobApplication::query()
            ->whereKey($jobInterview->job_application_id)
            ->where('user_id', $user->id)
            ->exists();
    }
}
