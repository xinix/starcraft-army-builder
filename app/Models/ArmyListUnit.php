<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * @property int $id
 * @property int $army_list_id
 * @property int $unit_id
 * @property int $unit_composition_id
 * @property int $position
 * @property-read ArmyList $armyList
 * @property-read Unit $unit
 * @property-read UnitComposition $composition
 * @property-read Collection<int, UnitUpgrade> $upgrades
 */
#[Fillable(['unit_id', 'unit_composition_id', 'position'])]
class ArmyListUnit extends Model
{
    public $timestamps = false;

    /**
     * @return BelongsTo<ArmyList, $this>
     */
    public function armyList(): BelongsTo
    {
        return $this->belongsTo(ArmyList::class);
    }

    /**
     * @return BelongsTo<Unit, $this>
     */
    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    /**
     * @return BelongsTo<UnitComposition, $this>
     */
    public function composition(): BelongsTo
    {
        return $this->belongsTo(UnitComposition::class, 'unit_composition_id');
    }

    /**
     * @return BelongsToMany<UnitUpgrade, $this>
     */
    public function upgrades(): BelongsToMany
    {
        return $this->belongsToMany(UnitUpgrade::class)->orderBy('position');
    }

    public function mineralCost(): int
    {
        return $this->composition->mineral_cost
            + (int) $this->upgrades->sum(fn (UnitUpgrade $upgrade): int => $upgrade->costFor($this->composition));
    }
}
