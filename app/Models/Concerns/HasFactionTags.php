<?php

namespace App\Models\Concerns;

use App\Models\Faction;

/**
 * @property list<string> $tags
 */
trait HasFactionTags
{
    /**
     * Every tag on this card must also appear on the faction card (rulebook 9.1.2).
     */
    public function isAllowedFor(Faction $faction): bool
    {
        return array_diff($this->tags, $faction->tags) === [];
    }

    /**
     * The first tag that keeps this card out of the given faction's army.
     */
    public function missingTagFor(Faction $faction): ?string
    {
        return array_values(array_diff($this->tags, $faction->tags))[0] ?? null;
    }
}
