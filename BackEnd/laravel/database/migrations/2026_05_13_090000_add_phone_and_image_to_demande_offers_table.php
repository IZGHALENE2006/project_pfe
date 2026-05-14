<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('demande_offers', function (Blueprint $table) {
            if (! Schema::hasColumn('demande_offers', 'phone')) {
                $table->string('phone', 30)->nullable()->after('message');
            }

            if (! Schema::hasColumn('demande_offers', 'image')) {
                $table->string('image')->nullable()->after('phone');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('demande_offers', function (Blueprint $table) {
            if (Schema::hasColumn('demande_offers', 'image')) {
                $table->dropColumn('image');
            }

            if (Schema::hasColumn('demande_offers', 'phone')) {
                $table->dropColumn('phone');
            }
        });
    }
};
