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
        Schema::create('units', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('race')->index();
            $table->string('abbreviation', 4);
            $table->string('army_slot');
            $table->boolean('is_unique')->default(false);
            $table->json('tags');
            $table->timestamps();
        });

        Schema::create('unit_compositions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('unit_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('position');
            $table->unsignedTinyInteger('models');
            $table->unsignedTinyInteger('supply');
            $table->unsignedSmallInteger('mineral_cost');
            $table->timestamps();

            $table->unique(['unit_id', 'position']);
        });

        Schema::create('unit_upgrades', function (Blueprint $table) {
            $table->id();
            $table->foreignId('unit_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('position');
            $table->string('name');
            $table->boolean('is_specialist')->default(false);
            $table->string('replaces')->nullable();
            $table->json('costs');
            $table->timestamps();

            $table->unique(['unit_id', 'position']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('unit_upgrades');
        Schema::dropIfExists('unit_compositions');
        Schema::dropIfExists('units');
    }
};
