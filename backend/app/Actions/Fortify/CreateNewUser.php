<?php

namespace App\Actions\Fortify;

use App\Http\Requests\UserRequest;
use App\Models\User;
use App\Services\Admin\SubscriptionService;
use App\Support\BillingCycle;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules;

    public function __construct(private readonly SubscriptionService $subscriptions) {}

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, string>  $input
     *
     * @throws ValidationException
     */
    public function create(array $input): User
    {
        Validator::make($input, (new UserRequest)->rules())->validate();

        return DB::transaction(function () use ($input) {
            $user = User::create([
                'name' => $input['name'],
                'email' => $input['email'],
                'password' => Hash::make($input['password']),
            ]);

            $user->assignRole('user');

            $user->careerProfile()->create([]);

            $this->subscriptions->subscribe(
                $user,
                $this->subscriptions->defaultPlan(),
                BillingCycle::Monthly->value,
            );

            return $user;
        });
    }
}
