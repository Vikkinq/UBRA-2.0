<?php

namespace App\Models\Concerns;

use App\Models\Scopes\OwnedByAuthenticatedUserScope;
use Illuminate\Database\Eloquent\Builder;

trait BelongsToAuthenticatedUser
{
    public static function bootBelongsToAuthenticatedUser(): void
    {
        static::addGlobalScope(new OwnedByAuthenticatedUserScope);
    }

    public function scopeWithoutOwnershipScope(Builder $query): Builder
    {
        return $query->withoutGlobalScope(OwnedByAuthenticatedUserScope::class);
    }
}
