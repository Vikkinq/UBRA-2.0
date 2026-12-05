<?php

namespace App\Policies\Concerns;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;

trait AuthorizesUserOwnership
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return true;
    }

    protected function userOwns(User $user, Model $model): bool
    {
        return isset($model->user_id) && (int) $model->user_id === (int) $user->id;
    }
}
