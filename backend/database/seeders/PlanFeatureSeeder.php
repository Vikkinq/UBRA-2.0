<?php

namespace Database\Seeders;

use App\Models\Feature;
use App\Models\Plan;
use App\Services\ReferenceCodeService;
use App\Support\BillingCycle;
use App\Support\FeatureType;
use Illuminate\Database\Seeder;

class PlanFeatureSeeder extends Seeder
{
    public function run(ReferenceCodeService $referenceCodes): void
    {
        $features = [
            [
                'key' => 'applications.max',
                'name' => 'Application limit',
                'group' => 'Applications',
                'is_quantifiable' => true,
                'type' => FeatureType::Recurring,
                'sort_order' => 10,
            ],
            [
                'key' => 'documents.max',
                'name' => 'Document storage limit',
                'group' => 'Documents',
                'is_quantifiable' => true,
                'type' => FeatureType::Recurring,
                'sort_order' => 20,
            ],
            [
                'key' => 'interviews.reminders',
                'name' => 'Interview reminders',
                'group' => 'Interviews',
                'is_quantifiable' => false,
                'type' => FeatureType::Recurring,
                'sort_order' => 30,
            ],
            [
                'key' => 'export.csv',
                'name' => 'CSV export',
                'group' => 'Reports',
                'is_quantifiable' => false,
                'type' => FeatureType::NonRecurring,
                'sort_order' => 40,
            ],
            [
                'key' => 'resume.builder',
                'name' => 'Resume builder',
                'group' => 'Career',
                'is_quantifiable' => false,
                'type' => FeatureType::Recurring,
                'sort_order' => 50,
            ],
        ];

        $featureModels = [];

        foreach ($features as $row) {
            $featureModels[$row['key']] = Feature::query()->updateOrCreate(
                ['key' => $row['key']],
                [
                    'name' => $row['name'],
                    'group' => $row['group'],
                    'is_quantifiable' => $row['is_quantifiable'],
                    'type' => $row['type'],
                    'sort_order' => $row['sort_order'],
                    'is_active' => true,
                ],
            );
        }

        $plans = [
            [
                'slug' => 'free',
                'name' => 'Free',
                'is_default' => true,
                'sort_order' => 1,
                'monthly' => 0,
                'yearly' => 0,
                'features' => [
                    'applications.max' => 30,
                    'documents.max' => 5,
                ],
            ],
            [
                'slug' => 'pro',
                'name' => 'Pro',
                'is_default' => false,
                'sort_order' => 2,
                'monthly' => 199,
                'yearly' => 1990,
                'features' => [
                    'applications.max' => null,
                    'documents.max' => 50,
                    'interviews.reminders' => null,
                    'export.csv' => null,
                ],
            ],
            [
                'slug' => 'premium',
                'name' => 'Premium',
                'is_default' => false,
                'sort_order' => 3,
                'monthly' => 399,
                'yearly' => 3990,
                'features' => [
                    'applications.max' => null,
                    'documents.max' => null,
                    'interviews.reminders' => null,
                    'export.csv' => null,
                    'resume.builder' => null,
                ],
            ],
        ];

        foreach ($plans as $row) {
            $plan = Plan::query()->withTrashed()->firstOrNew(['slug' => $row['slug']]);

            if ($plan->trashed()) {
                $plan->restore();
            }

            if (! $plan->exists) {
                $plan->plan_code = $referenceCodes->next('plan', 'PLAN');
            }

            $plan->fill([
                'name' => $row['name'],
                'description' => null,
                'trial_days' => 0,
                'is_default' => $row['is_default'],
                'is_active' => true,
                'is_public' => true,
                'sort_order' => $row['sort_order'],
            ]);
            $plan->save();

            if ($row['is_default']) {
                Plan::query()
                    ->where('id', '!=', $plan->id)
                    ->update(['is_default' => false]);
            }

            $plan->prices()->updateOrCreate(
                ['billing_cycle' => BillingCycle::Monthly->value],
                ['amount' => $row['monthly'], 'is_active' => true],
            );
            $plan->prices()->updateOrCreate(
                ['billing_cycle' => BillingCycle::Yearly->value],
                ['amount' => $row['yearly'], 'is_active' => true],
            );

            $sync = [];
            foreach ($row['features'] as $featureKey => $value) {
                $sync[$featureModels[$featureKey]->id] = ['value' => $value];
            }

            $plan->features()->sync($sync);
        }
    }
}