<?php

namespace App\Http\Controllers;

use App\Models\ArmyList;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

/**
 * Turns the public link of an army list on and off.
 */
class ArmyListShareController extends Controller
{
    /**
     * Create the public link (or keep the existing one).
     */
    public function store(ArmyList $armyList): RedirectResponse
    {
        Gate::authorize('update', $armyList);

        $armyList->share();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Public link created.')]);

        return back();
    }

    /**
     * Revoke the public link. The old URL stops working.
     */
    public function destroy(ArmyList $armyList): RedirectResponse
    {
        Gate::authorize('update', $armyList);

        $armyList->stopSharing();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Sharing stopped.')]);

        return back();
    }
}
