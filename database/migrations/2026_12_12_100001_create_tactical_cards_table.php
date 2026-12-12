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
        Schema::create('tactical_cards', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('race')->index();
            $table->string('abbreviation', 4);
            $table->string('category')->default('tactical');
            $table->unsignedSmallInteger('gas_cost');
            $table->boolean('is_unique')->default(false);
            $table->json('tags');
            $table->json('slots');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tactical_cards');
    }
};
