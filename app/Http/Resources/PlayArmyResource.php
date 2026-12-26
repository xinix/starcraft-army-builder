<?php

namespace App\Http\Resources;

use App\Models\ArmyList;
use App\Models\Deployment;
use App\Models\Mission;
use App\Models\TacticalCard;
use App\Models\Unit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * An army for play mode: stat cards, card abilities and the scenarios the player brings.
 * The browser keeps this on the device, so a game goes on without a connection.
 *
 * Expects the relations in ArmyListSheetResource::RELATIONS to be loaded.
 *
 * @mixin ArmyList
 */
class PlayArmyResource extends JsonResource
{
    /**
     * Units a tactical card can turn another unit into during the game: card slug => unit slug.
     */
    private const MORPHS = ['cocoon' => 'ravager'];

    /**
     * @param  string  $key  What the browser stores this army under.
     */
    public function __construct(ArmyList $armyList, private readonly string $key)
    {
        parent::__construct($armyList);
    }

    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $sheet = (new ArmyListSheetResource($this->resource))->resolve($request);

        return [
            'key' => $this->key,
            'name' => $this->name,
            'scale' => $this->scale,
            'faction' => [
                'slug' => $this->faction->slug,
                'name' => $this->faction->name,
                'race' => $this->faction->race,
                'abbreviation' => $this->faction->abbreviation,
                'abilities' => $this->faction->abilities ?? [],
            ],
            'tactical_cards' => $this->tacticalCards->map(fn (TacticalCard $card) => [
                'slug' => $card->slug,
                'name' => $card->name,
                'abbreviation' => $card->abbreviation,
                'category' => $card->category,
                'abilities' => $card->abilities ?? [],
            ])->values()->all(),
            'units' => $sheet['units'],
            'tokens' => [...$sheet['tokens'], ...$this->morphs()],
            'missions' => $this->missions->map(fn (Mission $mission) => $mission->slug)->values()->all(),
            'deployments' => $this->deployments->map(fn (Deployment $deployment) => $deployment->slug)->values()->all(),
        ];
    }

    /**
     * Stat cards of units that can appear through a morph, in the shape of a token.
     *
     * @return list<array<string, mixed>>
     */
    private function morphs(): array
    {
        $morphs = [];

        foreach (self::MORPHS as $card => $slug) {
            $source = $this->tacticalCards->firstWhere('slug', $card);

            if ($source === null) {
                continue;
            }

            $unit = Unit::query()->where('slug', $slug)->sole();
            $morphs[] = ['slug' => $unit->slug, 'name' => $unit->name, ...($unit->profile ?? []), 'sources' => [$source->name]];
        }

        return $morphs;
    }
}
