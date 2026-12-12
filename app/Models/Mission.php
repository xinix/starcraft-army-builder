<?php

namespace App\Models;

use App\Enums\EngagementScale;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Mission cards are double-sided: one side per engagement scale, same name.
 *
 * @property int $id
 * @property string $slug
 * @property string $name
 * @property string $abbreviation
 * @property string|null $note
 * @property array<string, array{starting_supply: int, supply_per_round: int, game_length: int, instant_win_lead: int|null, markers_start: string}> $sides
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['slug', 'name', 'abbreviation', 'note', 'sides'])]
class Mission extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sides' => 'array',
        ];
    }

    public function hasSide(EngagementScale $scale): bool
    {
        return isset($this->sides[$scale->value]);
    }
}
