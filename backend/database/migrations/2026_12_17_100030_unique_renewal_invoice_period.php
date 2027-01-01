<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Period timestamps are local wall times. Only renewal invoices reserve a cycle.
        $day = DB::getDriverName() === 'sqlite' ? 'date(period_starts)' : 'CAST(period_starts AS date)';
        DB::statement("CREATE UNIQUE INDEX invoices_renewal_period_unique
            ON invoices (subscription_id, ($day)) WHERE type = 'renewal'");
    }

    public function down(): void
    {
        DB::statement('DROP INDEX invoices_renewal_period_unique');
    }
};
