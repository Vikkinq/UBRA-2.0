<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscription_plan_changes', function (Blueprint $table) {
            $table->date('cycle_starts_on')->nullable();
            $table->date('cycle_ends_on')->nullable();
            $table->decimal('proration_amount', 10, 2)->nullable();
            // Account deletion cascades through both subscriptions and invoices.
            $table->foreignId('invoice_id')->nullable()->constrained('invoices')
                ->noActionOnDelete()->deferrable()->initiallyImmediate(false);
            $table->index(['subscription_id', 'cycle_ends_on', 'invoice_id'], 'plan_changes_pending_cycle');
        });
    }

    public function down(): void
    {
        Schema::table('subscription_plan_changes', function (Blueprint $table) {
            $table->dropIndex('plan_changes_pending_cycle');
            $table->dropConstrainedForeignId('invoice_id');
            $table->dropColumn(['cycle_starts_on', 'cycle_ends_on', 'proration_amount']);
        });
    }
};
