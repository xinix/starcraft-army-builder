<?php

namespace App\Models;

use App\Enums\ArmySlot;
use App\Enums\CardCategory;
use App\Enums\Race;
use App\Models\Concerns\HasFactionTags;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $slug
 * @property string $name
 * @property Race $race
 * @property string $abbreviation
 * @property CardCategory $category
 * @property int $gas_cost
 * @property bool $is_unique
 * @property list<string> $tags
 * @property list<array<string, mixed>>|null $tokens Stat cards of the tokens this card can put on the battlefield.
 * @property list<array{phase: string, name: string, type: string, cost: string|null, text: string}>|null $abilities Special abilities on the card's rules side.
 * @property array<string, int> $slots
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['slug', 'name', 'race', 'abbreviation', 'category', 'gas_cost', 'is_unique', 'tags', 'slots', 'tokens', 'abilities'])]
class TacticalCard extends Model
{
    use HasFactionTags;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'race' => Race::class,
            'category' => CardCategory::class,
            'is_unique' => 'boolean',
            'tags' => 'array',
            'tokens' => 'array',
            'abilities' => 'array',
            'slots' => 'array',
        ];
    }

    public function slotsFor(ArmySlot $slot): int
    {
        return $this->slots[$slot->value] ?? 0;
    }
}
