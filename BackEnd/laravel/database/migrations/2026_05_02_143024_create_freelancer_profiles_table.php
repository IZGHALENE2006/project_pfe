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
        Schema::create('freelancer_profiles', function (Blueprint $table) {
            $table->id();
              $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();

    $table->string('city');
    $table->text('description')->nullable();
    $table->json('zones')->nullable();
    $table->text('experience')->nullable();
    $table->text('certificates')->nullable();
    $table->string('image_profile')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('freelancer_profiles');
    }
};
