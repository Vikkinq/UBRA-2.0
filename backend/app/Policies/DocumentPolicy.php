<?php

namespace App\Policies;

use App\Models\Document;
use App\Models\User;
use App\Policies\Concerns\AuthorizesUserOwnership;

class DocumentPolicy
{
    use AuthorizesUserOwnership;

    public function view(User $user, Document $document): bool
    {
        return $this->userOwns($user, $document);
    }

    public function update(User $user, Document $document): bool
    {
        return $this->userOwns($user, $document);
    }

    public function delete(User $user, Document $document): bool
    {
        return $this->userOwns($user, $document);
    }
}
