<?php

namespace App\Support\Army;

use App\Models\Unit;
use App\Models\UnitComposition;
use App\Models\UnitUpgrade;
use Illuminate\Support\Collection;

/**
 * One recruited unit in a roster: the unit card, the chosen composition and the purchased upgrades.
 */
final readonly class RosterUnit
{
    /**
     * @param  Collection<int, UnitUpgrade>  $upgrades
     * @param  list<int>  $invalidUpgradeIds  Requested upgrade ids that are not on this unit's card.
     */
    public function __construct(
        public Unit $unit,
        public ?UnitComposition $composition,
        public Collection $upgrades,
        public array $invalidUpgradeIds = [],
    ) {}

    public function supply(): int
    {
        return $this->composition->supply ?? 0;
    }

    public function mineralCost(): int
    {
        if ($this->composition === null) {
            return 0;
        }

        return $this->composition->mineral_cost
            + (int) $this->upgrades->sum(fn (UnitUpgrade $upgrade): int => $upgrade->costFor($this->composition));
    }
}
