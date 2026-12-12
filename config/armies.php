<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Saved Army Lists Per User
    |--------------------------------------------------------------------------
    |
    | The number of army lists one user can keep. Saving a new list beyond
    | this limit is refused until an older one is deleted; existing lists
    | can always be updated.
    |
    */

    'max_per_user' => (int) env('ARMY_LISTS_MAX', 24),

];
