<?php

namespace App\Http\Controllers;

use App\Actions\Armies\CopyArmyList;
use App\Models\ArmyList;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/**
 * Adds a shared army list to the visitor's own armies, such as after scanning its QR code.
 * Visitors without an account keep it on their device instead (resources/js/lib/deviceArmies.ts).
 */
class SharedArmyListCopyController extends Controller
{
    public function store(Request $request, ArmyList $armyList, CopyArmyList $copyArmyList): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($copyArmyList->handle($user, $armyList, $armyList->name) === null) {
            throw ValidationException::withMessages([
                'armies' => 'You can save up to '.config('armies.max_per_user').' armies. Delete one first.',
            ]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Added to your armies.')]);

        return back();
    }
}
