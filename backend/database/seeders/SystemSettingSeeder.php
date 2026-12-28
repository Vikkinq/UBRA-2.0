<?php

namespace Database\Seeders;

use App\Models\SystemSetting;
use App\Services\SystemSettingService;
use Illuminate\Database\Seeder;

class SystemSettingSeeder extends Seeder
{
    public function run(): void
    {
        $general = [
            [
                'name' => 'app_name',
                'value' => 'UBRA',
                'type' => 'string',
                'description' => 'Application display name shown in the UI and emails.',
            ],
            [
                'name' => 'app_logo',
                'value' => '',
                'type' => 'string',
                'description' => 'Application logo URL or path (placeholder until upload is wired).',
            ],
        ];

        foreach ($general as $row) {
            SystemSetting::updateOrCreate(
                ['name' => $row['name']],
                [
                    'category' => 'general',
                    'value' => $row['value'],
                    'type' => $row['type'],
                    'description' => $row['description'],
                ],
            );
        }

        $documentNumbers = [
            ['entity' => 'user', 'label' => 'User', 'prefix' => 'USER'],
            ['entity' => 'admin', 'label' => 'Admin user', 'prefix' => 'ADMIN'],
            ['entity' => 'plan', 'label' => 'Plan', 'prefix' => 'PLAN'],
            ['entity' => 'subscription', 'label' => 'Subscription', 'prefix' => 'SUB'],
            ['entity' => 'invoice', 'label' => 'Invoice', 'prefix' => 'INV'],
            ['entity' => 'payment', 'label' => 'Payment', 'prefix' => 'PAY'],
        ];

        $allowedNames = [];

        foreach ($documentNumbers as $doc) {
            $name = 'doc_no.'.$doc['entity'];
            $allowedNames[] = $name;

            $value = json_encode([
                'entity' => $doc['entity'],
                'label' => $doc['label'],
                'prefix' => $doc['prefix'],
                'separator' => '-',
                'include_year' => true,
                'sequence_padding' => 4,
                'reset_yearly' => true,
            ], JSON_THROW_ON_ERROR);

            SystemSetting::updateOrCreate(
                ['name' => $name],
                [
                    'category' => 'document_number',
                    'value' => $value,
                    'type' => 'json',
                    'description' => "Numbering scheme for {$doc['label']} codes (e.g. {$doc['prefix']}-2026-0001).",
                ],
            );
        }

        SystemSetting::query()
            ->where('category', 'document_number')
            ->whereNotIn('name', $allowedNames)
            ->delete();

        app(SystemSettingService::class)->forgetCache();
    }
}