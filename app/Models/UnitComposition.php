<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * A Composition Option from the unit card: a model count with its supply value and mineral cost.
 *
 * @property int $id
 * @property int $unit_id
 * @property int $position
 * @property int $models
 * @property int $supply
 * @property int $mineral_cost
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Unit $unit
 */
#[Fillable(['unit_id', 'position', 'models', 'supply', 'mineral_cost'])]
class UnitComposition extends Model
{
    /**
     * @return BelongsTo<Unit, $this>
     */
    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }
}
