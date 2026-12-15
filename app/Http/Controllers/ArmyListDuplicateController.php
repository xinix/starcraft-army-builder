<?php

namespace App\Http\Controllers;

use App\Models\ArmyList;
use App\Models\ArmyListUnit;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Inertia\Inertia;

/**
 * Copies a saved army list into a new one, named "<name> (copy)". The copy is private: the public link is not copied.
 */
class ArmyListDuplicateController extends Controller
{
    public function store(Request $request, ArmyList $armyList): RedirectResponse
    {
        Gate::authorize('update', $armyList);

        /** @var User $user */
        $user = $request->user();
        $limit = (int) config('armies.max_per_user');

        if ($user->armyLists()->count() >= $limit) {
            Inertia::flash('toast', ['type' => 'error', 'message' => "You can save up to {$limit} armies. Delete one first."]);

            return back();
        }

        $armyList->load(['tacticalCards', 'units.upgrades', 'missions', 'deployments']);

        DB::transaction(function () use ($user, $armyList): void {
            $copy = $user->armyLists()->create([
                'name' => Str::limit($armyList->name, 73, '').' (copy)',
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
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Army list duplicated.')]);

        return back();
    }
}
