<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Faction card passives that let in units from another faction by combat tag,
 * such as Stukov's Forces taking Terran Ground + Mechanical units (Ashes of the UED).
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('factions', function (Blueprint $table) {
            $table->json('allied_units')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('factions', fn (Blueprint $table) => $table->dropColumn('allied_units'));
    }
};
