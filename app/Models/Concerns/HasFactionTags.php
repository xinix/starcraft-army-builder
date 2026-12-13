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
        return array_diff($this->tags, $this->tagsAllowedBy($faction)) === [];
    }

    /**
     * The first tag that keeps this card out of the given faction's army.
     */
    public function missingTagFor(Faction $faction): ?string
    {
        return array_values(array_diff($this->tags, $this->tagsAllowedBy($faction)))[0] ?? null;
    }

    /**
     * The tags the faction card covers for this card.
     *
     * @return list<string>
     */
    protected function tagsAllowedBy(Faction $faction): array
    {
        return $faction->tags;
    }
}
