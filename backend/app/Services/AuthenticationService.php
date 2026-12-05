<?php

namespace App\Services;

use App\Models\User;

class AuthenticationService
{
    public function currentUserPayload(User $user): array
    {
        return [
            'ulid' => $user->ulid,
            'user_code' => $user->user_code,
            'name' => $user->name,
            'email' => $user->email,
            'roles' => $user->getRoleNames()->values()->all(),
            'permissions' => $user->getAllPermissions()->pluck('name')->values()->all(),
            'redirect_path' => $this->redirectPathFor($user),
            'career_profile' => $user->careerProfile,
        ];
    }

    public function redirectPathFor(User $user): string
    {
        return $user->isAdmin() ? '/admin/dashboard' : '/dashboard';
    }
}
