<?php

namespace App\Http\Resources;

use App\Enums\ArmySlot;
use App\Models\TacticalCard;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin TacticalCard
 */
class TacticalCardResource extends JsonResource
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
            'category' => $this->category,
            'gas_cost' => $this->gas_cost,
            'is_unique' => $this->is_unique,
            'tags' => $this->tags,
            'abilities' => $this->abilities ?? [],
            'slots' => collect(ArmySlot::cases())->mapWithKeys(fn (ArmySlot $slot) => [$slot->value => $this->slotsFor($slot)])->all(),
        ];
    }
}
