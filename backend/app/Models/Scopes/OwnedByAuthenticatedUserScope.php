<?php

namespace App\Models\Scopes;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;

/**
 * Limits queries to rows owned by the currently authenticated user.
 *
 * Skipped when there is no auth user (seeders, artisan). Implicit route model
 * binding therefore returns 404 for another user's id instead of leaking data.
 */
class OwnedByAuthenticatedUserScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        if (! auth()->check()) {
            return;
        }

        $builder->where($model->qualifyColumn('user_id'), auth()->id());
    }
}
