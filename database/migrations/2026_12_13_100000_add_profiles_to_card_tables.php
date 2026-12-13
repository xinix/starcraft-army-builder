<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Stat cards for the printable army sheet: unit and upgrade profiles, plus the tokens
 * (Scarab, Pylon, Auto-Turret, ...) a unit, faction or tactical card can put on the table.
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('units', function (Blueprint $table) {
            $table->json('profile')->nullable()->after('tags');
        });

        Schema::table('unit_upgrades', function (Blueprint $table) {
            $table->json('profile')->nullable()->after('costs');
        });

        Schema::table('factions', function (Blueprint $table) {
            $table->json('tokens')->nullable();
        });

        Schema::table('tactical_cards', function (Blueprint $table) {
            $table->json('tokens')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('units', fn (Blueprint $table) => $table->dropColumn('profile'));
        Schema::table('unit_upgrades', fn (Blueprint $table) => $table->dropColumn('profile'));
        Schema::table('factions', fn (Blueprint $table) => $table->dropColumn('tokens'));
        Schema::table('tactical_cards', fn (Blueprint $table) => $table->dropColumn('tokens'));
    }
};
