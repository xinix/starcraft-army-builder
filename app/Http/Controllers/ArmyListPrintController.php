<?php

namespace App\Http\Controllers;

use App\Http\Requests\PrintArmyDraftRequest;
use App\Http\Resources\ArmyListSheetResource;
use App\Models\ArmyList;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The printable sheet of an army list; the browser's print dialog turns it into paper or a PDF.
 */
class ArmyListPrintController extends Controller
{
    /**
     * Print one of your own lists.
     */
    public function show(ArmyList $armyList): Response
    {
        Gate::authorize('view', $armyList);

        return $this->render($armyList, route('armies.edit', $armyList));
    }

    /**
     * Print a list someone shared with you.
     */
    public function shared(ArmyList $armyList): Response
    {
        return $this->render($armyList, (string) $armyList->shareUrl());
    }

    /**
     * Print the army in the builder without saving it, such as a preset or a guest's army.
     */
    public function draft(PrintArmyDraftRequest $request): Response
    {
        // Guests have no account; an unsaved author with no name leaves the "by" line off the sheet.
        $author = $request->user() ?? new User(['name' => '']);

        return Inertia::render('armies/Print', [
            'sheet' => (new ArmyListSheetResource($request->roster()->toUnsavedArmyList($request->armyName(), $author)))->resolve(),
            'backUrl' => route('armies.create'),
        ]);
    }

    private function render(ArmyList $armyList, string $backUrl): Response
    {
        $armyList->load(ArmyListSheetResource::RELATIONS);

        return Inertia::render('armies/Print', [
            'sheet' => (new ArmyListSheetResource($armyList))->resolve(),
            'backUrl' => $backUrl,
        ]);
    }
}
