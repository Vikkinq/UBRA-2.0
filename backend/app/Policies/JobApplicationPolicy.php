<?php

namespace App\Policies;

use App\Models\JobApplication;
use App\Models\User;
use App\Policies\Concerns\AuthorizesUserOwnership;

class JobApplicationPolicy
{
    use AuthorizesUserOwnership;

    public function view(User $user, JobApplication $jobApplication): bool
    {
        return $this->userOwns($user, $jobApplication);
    }

    public function update(User $user, JobApplication $jobApplication): bool
    {
        return $this->userOwns($user, $jobApplication);
    }

    public function delete(User $user, JobApplication $jobApplication): bool
    {
        return $this->userOwns($user, $jobApplication);
    }
}
