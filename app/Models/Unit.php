<?php

namespace App\Models;

use App\Enums\ArmySlot;
use App\Enums\Race;
use App\Models\Concerns\HasFactionTags;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $slug
 * @property string $name
 * @property Race $race
 * @property string $abbreviation
 * @property ArmySlot $army_slot
 * @property bool $is_unique
 * @property list<string> $tags
 * @property array<string, mixed>|null $profile Stat card: stats, combat tags, weapons and abilities per phase, tokens.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Collection<int, UnitComposition> $compositions
 * @property-read Collection<int, UnitUpgrade> $upgrades
 */
#[Fillable(['slug', 'name', 'race', 'abbreviation', 'army_slot', 'is_unique', 'tags', 'profile'])]
class Unit extends Model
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
            'army_slot' => ArmySlot::class,
            'is_unique' => 'boolean',
            'tags' => 'array',
            'profile' => 'array',
        ];
    }

    /**
     * Combat tags from the unit's stat card (Ground, Mechanical, Biological, ...).
     *
     * @return list<string>
     */
    public function combatTags(): array
    {
        /** @var list<string> */
        return $this->profile['combat_tags'] ?? [];
    }

    /**
     * Faction card passives can let in units from another faction (see Faction::allies()).
     *
     * @return list<string>
     */
    protected function tagsAllowedBy(Faction $faction): array
    {
        return $faction->tagsFor($this);
    }

    /**
     * The model counts this unit can be fielded at, smallest first.
     *
     * @return HasMany<UnitComposition, $this>
     */
    public function compositions(): HasMany
    {
        return $this->hasMany(UnitComposition::class)->orderBy('position');
    }

    /**
     * @return HasMany<UnitUpgrade, $this>
     */
    public function upgrades(): HasMany
    {
        return $this->hasMany(UnitUpgrade::class)->orderBy('position');
    }
}
