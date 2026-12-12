<?php

namespace App\Http\Resources;

use App\Models\ArmyList;
use App\Models\ArmyListUnit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The list in the same shape the builder sends when saving.
 *
 * @mixin ArmyList
 */
class ArmyListResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'faction' => $this->faction->slug,
            'scale' => $this->scale,
            'tactical_cards' => $this->tacticalCards->pluck('slug'),
            'units' => $this->units->map(fn (ArmyListUnit $unit) => [
                'unit' => $unit->unit->slug,
                'composition' => $unit->unit_composition_id,
                'upgrades' => $unit->upgrades->modelKeys(),
            ]),
            'missions' => $this->missions->pluck('slug'),
            'deployments' => $this->deployments->pluck('slug'),
        ];
    }
}
