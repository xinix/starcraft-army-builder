<?php

namespace App\Http\Resources;

use App\Models\ArmyList;
use App\Models\ArmyListUnit;
use App\Models\Deployment;
use App\Models\Mission;
use App\Models\TacticalCard;
use App\Models\UnitUpgrade;
use App\Support\Army\ArmyValidator;
use App\Support\Army\Roster;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * An army list as a printable sheet: what was picked and what it cost, followed by the stat
 * cards of every unit and token the army can field.
 *
 * Expects user, faction, tacticalCards, units.unit, units.composition, units.upgrades,
 * missions and deployments to be loaded.
 *
 * @mixin ArmyList
 */
class ArmyListSheetResource extends JsonResource
{
    /**
     * Relations the sheet reads.
     */
    public const RELATIONS = ['user', 'faction', 'tacticalCards', 'units.unit', 'units.composition', 'units.upgrades', 'missions', 'deployments'];

    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'name' => $this->name,
            'author' => $this->user->name,
            'updated_at' => $this->updated_at?->toIso8601String(),
            'faction' => [
                'name' => $this->faction->name,
                'race' => $this->faction->race,
                'abbreviation' => $this->faction->abbreviation,
            ],
            'scale' => $this->scale,
            'minerals' => ['used' => $this->mineralsUsed(), 'limit' => $this->scale->mineralLimit()],
            'gas' => ['used' => $this->gasUsed(), 'limit' => $this->scale->gasLimit()],
            'is_valid' => app(ArmyValidator::class)->validate(Roster::fromArmyList($this->resource)) === [],
            'share_url' => $this->resource->shareUrl(),
            'qr_url' => $this->share_token === null ? null : route('armies.shared.qr', $this->share_token),
            'tactical_cards' => $this->tacticalCards->map(fn (TacticalCard $card) => [
                'name' => $card->name,
                'category' => $card->category,
                'gas_cost' => $card->gas_cost,
                'is_unique' => $card->is_unique,
            ])->all(),
            'units' => $this->units->map(fn (ArmyListUnit $entry) => [
                'slug' => $entry->unit->slug,
                'name' => $entry->unit->name,
                'army_slot' => $entry->unit->army_slot,
                'is_unique' => $entry->unit->is_unique,
                'models' => $entry->composition->models,
                'supply' => $entry->composition->supply,
                'base_cost' => $entry->composition->mineral_cost,
                'mineral_cost' => $entry->mineralCost(),
                'upgrades' => $entry->upgrades->map(fn (UnitUpgrade $upgrade) => [
                    'name' => $upgrade->name,
                    'cost' => $upgrade->costFor($entry->composition),
                    'is_specialist' => $upgrade->is_specialist,
                    'replaces' => $upgrade->replaces,
                    'profile' => $upgrade->profile,
                ])->all(),
                'profile' => $entry->unit->profile === null ? null : [
                    ...$entry->unit->profile,
                    'combat_tags' => $this->faction->combatTagsFor($entry->unit),
                ],
            ])->all(),
            'missions' => $this->missions->map(fn (Mission $mission) => [
                'name' => $mission->name,
                'note' => $mission->note,
            ])->all(),
            'deployments' => $this->deployments->map(fn (Deployment $deployment) => [
                'name' => $deployment->name,
                'markers' => $deployment->markers,
            ])->all(),
            'tokens' => $this->tokens(),
        ];
    }

    /**
     * Token stat cards from the faction, tactical cards and units, each listed once with what brings it.
     *
     * @return list<array<string, mixed>>
     */
    private function tokens(): array
    {
        $sources = [[$this->faction->name, $this->faction->tokens]];

        foreach ($this->tacticalCards as $card) {
            $sources[] = [$card->name, $card->tokens];
        }

        foreach ($this->units as $entry) {
            $sources[] = [$entry->unit->name, $entry->unit->profile['tokens'] ?? null];
        }

        $tokens = [];

        foreach ($sources as [$source, $cards]) {
            foreach ($cards ?? [] as $card) {
                $name = $card['name'];
                $tokens[$name] ??= [...$card, 'sources' => []];

                if (! in_array($source, $tokens[$name]['sources'], true)) {
                    $tokens[$name]['sources'][] = $source;
                }
            }
        }

        return array_values($tokens);
    }
}
