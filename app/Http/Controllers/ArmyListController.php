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
     * Show the builder for a new army. Guests may build; saving needs an account.
     */
    public function create(Request $request, CardCatalog $catalog): Response
    {
        return Inertia::render('armies/Builder', [
            'catalog' => $catalog->toArray(),
            'armyList' => null,
            'armyLists' => Inertia::optional(fn (): array => $this->savedArmyLists($request)),
            'armyListLimit' => (int) config('armies.max_per_user'),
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
    public function edit(Request $request, ArmyList $armyList, CardCatalog $catalog): Response
    {
        Gate::authorize('update', $armyList);

        $armyList->load(['faction', 'tacticalCards', 'units.unit', 'units.upgrades', 'missions', 'deployments']);

        return Inertia::render('armies/Builder', [
            'catalog' => $catalog->toArray(),
            'armyList' => (new ArmyListResource($armyList))->resolve(),
            'armyLists' => Inertia::optional(fn (): array => $this->savedArmyLists($request)),
            'armyListLimit' => (int) config('armies.max_per_user'),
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

        $deletingOpenList = url()->previous() === route('armies.edit', $armyList);

        $armyList->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Army list deleted.')]);

        return $deletingOpenList ? to_route('armies.create') : back();
    }

    /**
     * The signed-in user's lists for the Saved armies window, newest first.
     *
     * @return list<array<string, mixed>>
     */
    private function savedArmyLists(Request $request): array
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return [];
        }

        $armyLists = $user->armyLists()
            ->with(['faction', 'tacticalCards', 'units.unit', 'units.composition', 'units.upgrades', 'missions', 'deployments'])
            ->latest('updated_at')
            ->get();

        /** @var list<array<string, mixed>> */
        return ArmyListSummaryResource::collection($armyLists)->resolve();
    }
}
