<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $unit_id
 * @property int $position
 * @property string $name
 * @property bool $is_specialist
 * @property string|null $replaces
 * @property list<int> $costs Mineral cost per composition position.
 * @property array<string, mixed>|null $profile The weapons and abilities this upgrade adds, by phase.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Unit $unit
 */
#[Fillable(['unit_id', 'position', 'name', 'is_specialist', 'replaces', 'costs', 'profile'])]
class UnitUpgrade extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_specialist' => 'boolean',
            'costs' => 'array',
            'profile' => 'array',
        ];
    }

    /**
     * @return BelongsTo<Unit, $this>
     */
    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function costFor(UnitComposition $composition): int
    {
        return $this->costs[$composition->position] ?? $this->costs[0];
    }
}
