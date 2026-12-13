<?php

namespace App\Support\Army;

use App\Enums\ArmySlot;
use App\Enums\EngagementScale;
use App\Models\ArmyList;
use App\Models\ArmyListUnit;
use App\Models\Deployment;
use App\Models\Faction;
use App\Models\Mission;
use App\Models\TacticalCard;
use App\Models\Unit;
use App\Models\UnitUpgrade;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Collection;

/**
 * An army list with every card resolved to its model, ready to be checked against the army building rules.
 */
final readonly class Roster
{
    /**
     * @param  Collection<int, TacticalCard>  $tacticalCards  One entry per copy.
     * @param  Collection<int, RosterUnit>  $units
     * @param  Collection<int, Mission>  $missions
     * @param  Collection<int, Deployment>  $deployments
     */
    public function __construct(
        public Faction $faction,
        public EngagementScale $scale,
        public Collection $tacticalCards,
        public Collection $units,
        public Collection $missions,
        public Collection $deployments,
    ) {}

    /**
     * Build a roster from the builder payload (slugs for cards, ids for compositions and upgrades).
     *
     * @param  array{faction: string, scale: string, tactical_cards?: list<string>, units?: list<array{unit: string, composition: int, upgrades?: list<int>}>, missions?: list<string>, deployments?: list<string>}  $input
     */
    public static function fromInput(array $input): self
    {
        $cards = TacticalCard::query()->whereIn('slug', $input['tactical_cards'] ?? [])->get()->keyBy('slug');
        $units = Unit::query()
            ->with(['compositions', 'upgrades'])
            ->whereIn('slug', collect($input['units'] ?? [])->pluck('unit'))
            ->get()
            ->keyBy('slug');
        $missions = Mission::query()->whereIn('slug', $input['missions'] ?? [])->get()->keyBy('slug');
        $deployments = Deployment::query()->whereIn('slug', $input['deployments'] ?? [])->get()->keyBy('slug');

        return new self(
            faction: Faction::query()->where('slug', $input['faction'])->firstOrFail(),
            scale: EngagementScale::from($input['scale']),
            tacticalCards: collect($input['tactical_cards'] ?? [])->map(fn (string $slug) => $cards[$slug])->values(),
            units: collect($input['units'] ?? [])->map(function (array $entry) use ($units): RosterUnit {
                $unit = $units[$entry['unit']];
                $upgradeIds = $entry['upgrades'] ?? [];

                return new RosterUnit(
                    unit: $unit,
                    composition: $unit->compositions->firstWhere('id', $entry['composition']),
                    upgrades: $unit->upgrades
                        ->filter(fn (UnitUpgrade $upgrade): bool => in_array($upgrade->id, $upgradeIds, true))
                        ->values()
                        ->toBase(),
                    invalidUpgradeIds: array_values(array_diff($upgradeIds, $unit->upgrades->modelKeys())),
                );
            })->values(),
            missions: collect($input['missions'] ?? [])->map(fn (string $slug) => $missions[$slug])->values(),
            deployments: collect($input['deployments'] ?? [])->map(fn (string $slug) => $deployments[$slug])->values(),
        );
    }

    public static function fromArmyList(ArmyList $armyList): self
    {
        $armyList->loadMissing([
            'faction', 'tacticalCards', 'units.unit', 'units.composition', 'units.upgrades', 'missions', 'deployments',
        ]);

        return new self(
            faction: $armyList->faction,
            scale: $armyList->scale,
            tacticalCards: $armyList->tacticalCards->toBase(),
            units: $armyList->units->map(fn (ArmyListUnit $unit): RosterUnit => new RosterUnit(
                unit: $unit->unit,
                composition: $unit->composition,
                upgrades: $unit->upgrades->toBase(),
            ))->toBase(),
            missions: $armyList->missions->toBase(),
            deployments: $armyList->deployments->toBase(),
        );
    }

    /**
     * The roster as an army list that is never saved, with every relation the printable sheet reads already set.
     */
    public function toUnsavedArmyList(string $name, User $author): ArmyList
    {
        $armyList = new ArmyList;
        $armyList->forceFill([
            'name' => $name,
            'faction_id' => $this->faction->id,
            'scale' => $this->scale,
            'share_token' => null,
        ]);

        $units = $this->units->values()->map(function (RosterUnit $entry, int $position): ArmyListUnit {
            $unit = new ArmyListUnit;
            $unit->forceFill(['position' => $position]);

            return $unit
                ->setRelation('unit', $entry->unit)
                ->setRelation('composition', $entry->composition)
                ->setRelation('upgrades', new EloquentCollection($entry->upgrades->all()));
        });

        return $armyList
            ->setRelation('user', $author)
            ->setRelation('faction', $this->faction)
            ->setRelation('tacticalCards', new EloquentCollection($this->tacticalCards->all()))
            ->setRelation('units', new EloquentCollection($units->all()))
            ->setRelation('missions', new EloquentCollection($this->missions->all()))
            ->setRelation('deployments', new EloquentCollection($this->deployments->all()));
    }

    public function gasUsed(): int
    {
        return (int) $this->tacticalCards->sum('gas_cost');
    }

    public function mineralsUsed(): int
    {
        return (int) $this->units->sum(fn (RosterUnit $unit): int => $unit->mineralCost());
    }

    /**
     * Slots from the faction card plus every tactical card (rulebook 9.1.5).
     */
    public function slotsAvailable(ArmySlot $slot): int
    {
        return $this->faction->slotsFor($slot)
            + (int) $this->tacticalCards->sum(fn (TacticalCard $card): int => $card->slotsFor($slot));
    }

    /**
     * A unit fills slots of its type equal to its starting supply value (rulebook 9.1.6).
     */
    public function slotsUsed(ArmySlot $slot): int
    {
        return (int) $this->units
            ->filter(fn (RosterUnit $unit): bool => $unit->unit->army_slot === $slot)
            ->sum(fn (RosterUnit $unit): int => $unit->supply());
    }
}
