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
  Schema::create('offers', function (Blueprint $table) {
    $table->id();
    $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();

    $table->string('title');
    $table->text('description')->nullable();
    $table->string('city');
    $table->string('address')->nullable();
    $table->string('contract_type')->nullable();
    $table->decimal('salary', 10, 2)->nullable();
    $table->string('experience')->nullable();
    $table->json('skills')->nullable();
    $table->json('work_days')->nullable();
    $table->string('work_hours')->nullable();
    $table->enum('status', ['open', 'closed'])->default('open');

    $table->timestamps();
});
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('offers');
    }
};
