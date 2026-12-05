<?php

namespace Database\Seeders;

use App\Models\User;
use App\Services\ReferenceCodeService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(ReferenceCodeService $referenceCodeService): void
    {
        $password = 'password';

        $users = [
            [
                'name' => 'Super Admin',
                'email' => 'admin@gmail.com',
                'role' => 'super_admin',
            ],
            [
                'name' => 'Symon',
                'email' => 'symon@gmail.com',
                'role' => 'user',
            ],
            [
                'name' => 'Dragon',
                'email' => 'dragon@gmail.com',
                'role' => 'user',
            ],
        ];

        foreach ($users as $userData) {
            DB::transaction(function () use ($userData, $password, $referenceCodeService): void {
                $user = User::query()->firstOrNew(['email' => $userData['email']]);
                $user->name = $userData['name'];
                $user->password = Hash::make($password);
                $user->email_verified_at = Carbon::now();

                $isSuperAdmin = $userData['role'] === 'super_admin';

                if (blank($user->user_code)) {
                    $prefix = $isSuperAdmin ? 'ADMIN' : 'USER';
                    $entity = $isSuperAdmin ? 'admin' : 'user';
                    $user->user_code = $referenceCodeService->next($entity, $prefix);
                }

                $user->save();

                $user->syncRoles([$userData['role']]);

                if ($userData['role'] === 'user') {
                    $user->careerProfile()->firstOrCreate();
                }
            });
        }
    }
}
