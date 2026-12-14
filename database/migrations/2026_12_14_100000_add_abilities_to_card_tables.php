<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The special abilities printed on the rules side of tactical and faction cards.
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('factions', function (Blueprint $table) {
            $table->json('abilities')->nullable();
        });

        Schema::table('tactical_cards', function (Blueprint $table) {
            $table->json('abilities')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('factions', fn (Blueprint $table) => $table->dropColumn('abilities'));
        Schema::table('tactical_cards', fn (Blueprint $table) => $table->dropColumn('abilities'));
    }
};
