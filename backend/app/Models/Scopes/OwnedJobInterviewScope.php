<?php

namespace App\Models\Scopes;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;

/**
 * Ensures the interview's parent application also belongs to the auth user.
 */
class OwnedJobInterviewScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        if (! auth()->check()) {
            return;
        }

        $userId = auth()->id();

        $builder->whereHas('jobApplication', fn (Builder $query) => $query->where('user_id', $userId));
    }
}
