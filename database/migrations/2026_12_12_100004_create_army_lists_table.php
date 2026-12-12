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
        Schema::create('army_lists', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('faction_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('scale');
            $table->timestamps();
        });

        Schema::create('army_list_tactical_card', function (Blueprint $table) {
            $table->id();
            $table->foreignId('army_list_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tactical_card_id')->constrained()->restrictOnDelete();
        });

        Schema::create('army_list_units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('army_list_id')->constrained()->cascadeOnDelete();
            $table->foreignId('unit_id')->constrained()->restrictOnDelete();
            $table->foreignId('unit_composition_id')->constrained()->restrictOnDelete();
            $table->unsignedSmallInteger('position');
        });

        Schema::create('army_list_unit_unit_upgrade', function (Blueprint $table) {
            $table->foreignId('army_list_unit_id')->constrained()->cascadeOnDelete();
            $table->foreignId('unit_upgrade_id')->constrained()->restrictOnDelete();

            $table->primary(['army_list_unit_id', 'unit_upgrade_id']);
        });

        Schema::create('army_list_mission', function (Blueprint $table) {
            $table->foreignId('army_list_id')->constrained()->cascadeOnDelete();
            $table->foreignId('mission_id')->constrained()->restrictOnDelete();

            $table->primary(['army_list_id', 'mission_id']);
        });

        Schema::create('army_list_deployment', function (Blueprint $table) {
            $table->foreignId('army_list_id')->constrained()->cascadeOnDelete();
            $table->foreignId('deployment_id')->constrained()->restrictOnDelete();

            $table->primary(['army_list_id', 'deployment_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('army_list_deployment');
        Schema::dropIfExists('army_list_mission');
        Schema::dropIfExists('army_list_unit_unit_upgrade');
        Schema::dropIfExists('army_list_units');
        Schema::dropIfExists('army_list_tactical_card');
        Schema::dropIfExists('army_lists');
    }
};
