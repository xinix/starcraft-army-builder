<?php

namespace App\Actions\Armies;

use App\Models\ArmyList;
use App\Models\User;
use App\Support\Army\Roster;
use App\Support\Army\RosterUnit;
use Illuminate\Support\Facades\DB;

class SaveArmyList
{
    /**
     * Create the list, or replace the contents of an existing one, from a validated roster.
     */
    public function handle(User $user, Roster $roster, string $name, ?ArmyList $armyList = null): ArmyList
    {
        return DB::transaction(function () use ($user, $roster, $name, $armyList): ArmyList {
            $armyList ??= $user->armyLists()->make();

            $armyList->fill([
                'name' => $name,
                'faction_id' => $roster->faction->id,
                'scale' => $roster->scale,
            ])->save();

            $armyList->tacticalCards()->detach();
            $armyList->tacticalCards()->attach($roster->tacticalCards->pluck('id')->all());

            $armyList->units()->delete();
            $roster->units->values()->each(function (RosterUnit $entry, int $position) use ($armyList): void {
                $armyList->units()
                    ->create([
                        'unit_id' => $entry->unit->id,
                        'unit_composition_id' => $entry->composition?->id,
                        'position' => $position,
                    ])
                    ->upgrades()
                    ->attach($entry->upgrades->pluck('id')->all());
            });

            $armyList->missions()->sync($roster->missions->pluck('id')->all());
            $armyList->deployments()->sync($roster->deployments->pluck('id')->all());

            return $armyList;
        });
    }
}
