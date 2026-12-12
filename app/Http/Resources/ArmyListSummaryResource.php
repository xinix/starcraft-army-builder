<?php

namespace App\Http\Resources;

use App\Models\ArmyList;
use App\Support\Army\ArmyValidator;
use App\Support\Army\Roster;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ArmyList
 */
class ArmyListSummaryResource extends JsonResource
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
            'faction' => [
                'name' => $this->faction->name,
                'race' => $this->faction->race,
                'abbreviation' => $this->faction->abbreviation,
            ],
            'scale' => $this->scale,
            'minerals' => ['used' => $this->mineralsUsed(), 'limit' => $this->scale->mineralLimit()],
            'gas' => ['used' => $this->gasUsed(), 'limit' => $this->scale->gasLimit()],
            'unit_count' => $this->units->count(),
            'is_valid' => app(ArmyValidator::class)->validate(Roster::fromArmyList($this->resource)) === [],
            'updated_at' => $this->updated_at?->toIso8601String(),
            'share_url' => $this->resource->shareUrl(),
            'qr_url' => $this->share_token === null ? null : route('armies.shared.qr', $this->share_token),
        ];
    }
}
