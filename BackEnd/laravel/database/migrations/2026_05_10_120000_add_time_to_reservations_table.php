<?php

use Carbon\Carbon;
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
        if (! Schema::hasTable('reservations')) {
            return;
        }

        if (! Schema::hasColumn('reservations', 'time')) {
            Schema::table('reservations', function (Blueprint $table) {
                $table->time('time')->nullable()->after('date');
            });
        }

        DB::table('reservations')
            ->select(['id', 'date'])
            ->orderBy('id')
            ->chunkById(200, function ($rows) {
                foreach ($rows as $row) {
                    $parsed = Carbon::parse($row->date);

                    DB::table('reservations')
                        ->where('id', $row->id)
                        ->update(['time' => $parsed->format('H:i:s')]);
                }
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasTable('reservations') || ! Schema::hasColumn('reservations', 'time')) {
            return;
        }

        Schema::table('reservations', function (Blueprint $table) {
            $table->dropColumn('time');
        });
    }
};

