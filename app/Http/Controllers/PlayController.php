<?php

namespace App\Http\Controllers;

use App\Http\Requests\PrintArmyDraftRequest;
use App\Http\Resources\ArmyListSheetResource;
use App\Http\Resources\PlayArmyResource;
use App\Models\ArmyList;
use App\Models\User;
use App\Support\Army\CardCatalog;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Play mode: track a game with an army at the table. The server only hands over the army; the
 * game itself lives in the browser, so it goes on without a connection.
 */
class PlayController extends Controller
{
    public function __construct(private readonly CardCatalog $catalog) {}

    /**
     * Continue the game on this device. This page holds nothing personal: play mode saves it for offline use.
     */
    public function index(): Response
    {
        return $this->render(null, route('armies.create'));
    }

    /**
     * Play with one of your own lists.
     */
    public function show(ArmyList $armyList): Response
    {
        Gate::authorize('view', $armyList);

        return $this->render($this->saved($armyList), route('armies.edit', $armyList));
    }

    /**
     * Play with a list someone shared.
     */
    public function shared(ArmyList $armyList): Response
    {
        return $this->render($this->saved($armyList), (string) $armyList->shareUrl());
    }

    /**
     * Play with the army in the builder without saving it, such as a preset or a guest's army. For a shared
     * army kept on the device, "list" names the original, so the browser doesn't store that army twice.
     */
    public function draft(PrintArmyDraftRequest $request): Response
    {
        $armyList = $request->roster()->toUnsavedArmyList($request->armyName(), new User(['name' => '']));

        return $this->render(new PlayArmyResource($armyList, $request->listId > 0 ? "list-{$request->listId}" : 'draft'), route('armies.create'));
    }

    private function saved(ArmyList $armyList): PlayArmyResource
    {
        $armyList->load(ArmyListSheetResource::RELATIONS);

        return new PlayArmyResource($armyList, "list-{$armyList->id}");
    }

    private function render(?PlayArmyResource $army, string $backUrl): Response
    {
        $catalog = $this->catalog->toArray();

        return Inertia::render('armies/Play', [
            'army' => $army?->resolve(),
            'missions' => $catalog['missions'],
            'deployments' => $catalog['deployments'],
            'backUrl' => $backUrl,
        ]);
    }
}
