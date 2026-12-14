<?php

namespace App\Http\Resources;

use App\Enums\ArmySlot;
use App\Models\Faction;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Faction
 */
class FactionResource extends JsonResource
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
            'tags' => $this->tags,
            'slots' => collect(ArmySlot::cases())->mapWithKeys(fn (ArmySlot $slot) => [$slot->value => $this->slotsFor($slot)])->all(),
            'required_card' => $this->required_card_category === null ? null : [
                'category' => $this->required_card_category,
                'count' => $this->required_card_count,
            ],
            'allied_units' => $this->allied_units,
            'abilities' => $this->abilities ?? [],
        ];
    }
}
