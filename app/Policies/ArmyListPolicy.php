<?php

namespace App\Policies;

use App\Models\ArmyList;
use App\Models\User;

class ArmyListPolicy
{
    /**
     * Determine whether the user can view the army list.
     */
    public function view(User $user, ArmyList $armyList): bool
    {
        return $user->id === $armyList->user_id;
    }

    /**
     * Determine whether the user can update the army list.
     */
    public function update(User $user, ArmyList $armyList): bool
    {
        return $user->id === $armyList->user_id;
    }

    /**
     * Determine whether the user can delete the army list.
     */
    public function delete(User $user, ArmyList $armyList): bool
    {
        return $user->id === $armyList->user_id;
    }
}
