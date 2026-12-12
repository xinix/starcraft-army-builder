<?php

namespace App\Http\Controllers;

use App\Actions\Armies\SaveArmyList;
use App\Http\Requests\SaveArmyListRequest;
use App\Http\Resources\ArmyListResource;
use App\Http\Resources\ArmyListSummaryResource;
use App\Models\ArmyList;
use App\Models\User;
use App\Support\Army\CardCatalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ArmyListController extends Controller
{
    /**
     * Show the user's saved army lists.
     */
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $armyLists = $user->armyLists()
            ->with(['faction', 'tacticalCards', 'units.unit', 'units.composition', 'units.upgrades', 'missions', 'deployments'])
            ->latest('updated_at')
            ->get();

        return Inertia::render('armies/Index', [
            'armyLists' => ArmyListSummaryResource::collection($armyLists)->resolve(),
        ]);
    }

    /**
     * Show the builder for a new army. Guests may build; saving needs an account.
     */
    public function create(CardCatalog $catalog): Response
    {
        return Inertia::render('armies/Builder', [
            'catalog' => $catalog->toArray(),
            'armyList' => null,
        ]);
    }

    /**
     * Save a new army list.
     */
    public function store(SaveArmyListRequest $request, SaveArmyList $saveArmyList): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $armyList = $saveArmyList->handle($user, $request->roster(), $request->string('name')->toString());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Army list saved.')]);

        return to_route('armies.edit', $armyList);
    }

    /**
     * Show the builder for a saved army list.
     */
    public function edit(ArmyList $armyList, CardCatalog $catalog): Response
    {
        Gate::authorize('update', $armyList);

        $armyList->load(['faction', 'tacticalCards', 'units.unit', 'units.upgrades', 'missions', 'deployments']);

        return Inertia::render('armies/Builder', [
            'catalog' => $catalog->toArray(),
            'armyList' => (new ArmyListResource($armyList))->resolve(),
        ]);
    }

    /**
     * Replace the contents of a saved army list.
     */
    public function update(SaveArmyListRequest $request, ArmyList $armyList, SaveArmyList $saveArmyList): RedirectResponse
    {
        Gate::authorize('update', $armyList);

        /** @var User $user */
        $user = $request->user();

        $saveArmyList->handle($user, $request->roster(), $request->string('name')->toString(), $armyList);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Army list saved.')]);

        return to_route('armies.edit', $armyList);
    }

    /**
     * Delete a saved army list.
     */
    public function destroy(ArmyList $armyList): RedirectResponse
    {
        Gate::authorize('delete', $armyList);

        $armyList->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Army list deleted.')]);

        return to_route('dashboard');
    }
}
