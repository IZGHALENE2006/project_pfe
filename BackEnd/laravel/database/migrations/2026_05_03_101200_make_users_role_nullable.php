<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE users MODIFY role ENUM('client', 'owner', 'freelancer') NULL");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::table('users')->whereNull('role')->update(['role' => 'client']);
            DB::statement("ALTER TABLE users MODIFY role ENUM('client', 'owner', 'freelancer') NOT NULL");
        }
    }
};
