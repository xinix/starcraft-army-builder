<?php

namespace App\Actions\Armies;

use App\Models\ArmyList;
use App\Models\ArmyListUnit;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CopyArmyList
{
    /**
     * Copy a list with all its cards, units and upgrades into the user's armies. The copy is
     * private: the public link is not copied. Returns null when the user has no room for another list.
     */
    public function handle(User $user, ArmyList $armyList, string $name): ?ArmyList
    {
        if ($user->armyLists()->count() >= (int) config('armies.max_per_user')) {
            return null;
        }

        $armyList->load(['tacticalCards', 'units.upgrades', 'missions', 'deployments']);

        return DB::transaction(function () use ($user, $armyList, $name): ArmyList {
            $copy = $user->armyLists()->create([
                'name' => $name,
                'faction_id' => $armyList->faction_id,
                'scale' => $armyList->scale,
            ]);

            $copy->tacticalCards()->attach($armyList->tacticalCards->pluck('id')->all());

            $armyList->units->each(function (ArmyListUnit $unit) use ($copy): void {
                $copy->units()
                    ->create([
                        'unit_id' => $unit->unit_id,
                        'unit_composition_id' => $unit->unit_composition_id,
                        'position' => $unit->position,
                    ])
                    ->upgrades()
                    ->attach($unit->upgrades->pluck('id')->all());
            });

            $copy->missions()->attach($armyList->missions->pluck('id')->all());
            $copy->deployments()->attach($armyList->deployments->pluck('id')->all());

            return $copy;
        });
    }
}
