<?php

namespace App\Http\Controllers;

use App\Actions\Armies\CopyArmyList;
use App\Models\ArmyList;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Inertia\Inertia;

/**
 * Copies one of your saved army lists into a new one, named "<name> (copy)".
 */
class ArmyListDuplicateController extends Controller
{
    public function store(Request $request, ArmyList $armyList, CopyArmyList $copyArmyList): RedirectResponse
    {
        Gate::authorize('update', $armyList);

        /** @var User $user */
        $user = $request->user();

        $copy = $copyArmyList->handle($user, $armyList, Str::limit($armyList->name, 73, '').' (copy)');

        Inertia::flash('toast', $copy === null
            ? ['type' => 'error', 'message' => 'You can save up to '.config('armies.max_per_user').' armies. Delete one first.']
            : ['type' => 'success', 'message' => __('Army list duplicated.')]);

        return back();
    }
}
