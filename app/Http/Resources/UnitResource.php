<?php

namespace App\Http\Resources;

use App\Models\Unit;
use App\Models\UnitComposition;
use App\Models\UnitUpgrade;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Unit
 */
class UnitResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'slug' => $this->slug,
            'name' => $this->name,
            'race' => $this->race,
            'abbreviation' => $this->abbreviation,
            'army_slot' => $this->army_slot,
            'is_unique' => $this->is_unique,
            'tags' => $this->tags,
            'combat_tags' => $this->combatTags(),
            'abilities' => self::abilities($this->profile['phases'] ?? []),
            'compositions' => $this->compositions->map(fn (UnitComposition $composition) => [
                'id' => $composition->id,
                'models' => $composition->models,
                'supply' => $composition->supply,
                'mineral_cost' => $composition->mineral_cost,
            ]),
            'upgrades' => $this->upgrades->map(fn (UnitUpgrade $upgrade) => [
                'id' => $upgrade->id,
                'name' => $upgrade->name,
                'is_specialist' => $upgrade->is_specialist,
                'replaces' => $upgrade->replaces,
                'costs' => $upgrade->costs,
                'abilities' => $upgrade->profile === null ? [] : self::abilities([$upgrade->profile]),
            ]),
        ];
    }

    /**
     * The special abilities of a stat card, flattened from its phase sections.
     *
     * @param  array<int, mixed>  $sections  Each with a phase and a list of abilities.
     * @return list<array{phase: string|null, name: string, type: string, cost: string|null, text: string}>
     */
    private static function abilities(array $sections): array
    {
        $abilities = [];

        foreach ($sections as $section) {
            foreach ($section['abilities'] ?? [] as $ability) {
                $abilities[] = [
                    'phase' => $section['phase'] ?? null,
                    'name' => $ability['name'],
                    'type' => $ability['type'],
                    'cost' => $ability['cost'] ?? null,
                    'text' => $ability['text'],
                ];
            }
        }

        return $abilities;
    }
}
