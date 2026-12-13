<?php

namespace App\Models;

use App\Enums\ArmySlot;
use App\Enums\CardCategory;
use App\Enums\Race;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $slug
 * @property string $name
 * @property Race $race
 * @property string $abbreviation
 * @property list<string> $tags
 * @property list<array<string, mixed>>|null $tokens Stat cards of the tokens this card can put on the battlefield.
 * @property array<string, int> $slots
 * @property CardCategory|null $required_card_category
 * @property int|null $required_card_count
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['slug', 'name', 'race', 'abbreviation', 'tags', 'slots', 'required_card_category', 'required_card_count', 'tokens'])]
class Faction extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'race' => Race::class,
            'tags' => 'array',
            'tokens' => 'array',
            'slots' => 'array',
            'required_card_category' => CardCategory::class,
        ];
    }

    public function slotsFor(ArmySlot $slot): int
    {
        return $this->slots[$slot->value] ?? 0;
    }
}
