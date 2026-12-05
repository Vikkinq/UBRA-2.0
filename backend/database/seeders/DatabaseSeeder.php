<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        // User::factory()->create([
        //     'name' => 'Test User',
        //     'email' => 'test@example.com',
        // ]);

        $this->call([
            IndustrySeeder::class,
            ApplicationStatusSeeder::class,
            EmploymentTypeSeeder::class,
            JobSourceSeeder::class,
            RolePermissionSeeder::class,
            PlanFeatureSeeder::class,
            UserSeeder::class,
            CompanySeeder::class,
            SystemSettingSeeder::class,
        ]);
    }
}
