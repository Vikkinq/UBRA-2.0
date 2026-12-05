<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('username')->nullable()->unique()->after('email');
            $table->string('contact')->nullable()->after('username');
            $table->string('avatar_path')->nullable()->after('contact');
            $table->string('google_id')->nullable()->unique()->after('avatar_path');
            $table->string('status')->default('active')->after('google_id');
            $table->index('status');
            $table->softDeletes();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('password')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropSoftDeletes();
            $table->dropIndex(['status']);
            $table->dropColumn([
                'username',
                'contact',
                'avatar_path',
                'google_id',
                'status',
            ]);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('password')->nullable(false)->change();
        });
    }
};
