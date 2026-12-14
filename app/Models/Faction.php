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
 * @property list<array{phase: string, name: string, type: string, cost: string|null, text: string}>|null $abilities Special abilities on the card's rules side.
 * @property array<string, int> $slots
 * @property CardCategory|null $required_card_category
 * @property int|null $required_card_count
 * @property array{faction_tag: string, combat_tags: list<string>, gains_combat_tag: string|null}|null $allied_units Units of another faction this card lets in by combat tag.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['slug', 'name', 'race', 'abbreviation', 'tags', 'slots', 'required_card_category', 'required_card_count', 'tokens', 'allied_units', 'abilities'])]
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
            'abilities' => 'array',
            'slots' => 'array',
            'allied_units' => 'array',
            'required_card_category' => CardCategory::class,
        ];
    }

    public function slotsFor(ArmySlot $slot): int
    {
        return $this->slots[$slot->value] ?? 0;
    }

    /**
     * Whether a faction card passive lets this unit in from another faction, such as Stukov's
     * Forces taking units with the Terran tag and both Ground and Mechanical combat tags.
     */
    public function allies(Unit $unit): bool
    {
        $rule = $this->allied_units;

        return $rule !== null
            && in_array($rule['faction_tag'], $unit->tags, true)
            && array_diff($rule['combat_tags'], $unit->combatTags()) === [];
    }

    /**
     * The faction tags this card covers for the given unit: its own, plus the allied faction's tag.
     *
     * @return list<string>
     */
    public function tagsFor(Unit $unit): array
    {
        return $this->allied_units !== null && $this->allies($unit)
            ? [...$this->tags, $this->allied_units['faction_tag']]
            : $this->tags;
    }

    /**
     * A unit's combat tags in this army: allied units gain the tag the passive gives them.
     *
     * @return list<string>
     */
    public function combatTagsFor(Unit $unit): array
    {
        $gained = $this->allied_units['gains_combat_tag'] ?? null;

        return $gained !== null && $this->allies($unit) && ! in_array($gained, $unit->combatTags(), true)
            ? [...$unit->combatTags(), $gained]
            : $unit->combatTags();
    }
}
