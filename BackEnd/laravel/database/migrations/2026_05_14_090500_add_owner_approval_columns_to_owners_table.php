<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('owners', function (Blueprint $table) {
            $table->boolean('active')->default(false)->after('image_profile');
            $table->string('approval_status', 20)->default('pending')->after('active');
            $table->timestamp('reviewed_at')->nullable()->after('approval_status');
            $table->foreignId('reviewed_by')->nullable()->after('reviewed_at')->constrained('users')->nullOnDelete();
            $table->text('rejection_reason')->nullable()->after('reviewed_by');

            $table->index('active');
            $table->index('approval_status');
        });

        DB::table('owners')->update([
            'active' => true,
            'approval_status' => 'approved',
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('owners', function (Blueprint $table) {
            $table->dropForeign(['reviewed_by']);
            $table->dropIndex(['active']);
            $table->dropIndex(['approval_status']);
            $table->dropColumn([
                'active',
                'approval_status',
                'reviewed_at',
                'reviewed_by',
                'rejection_reason',
            ]);
        });
    }
};
