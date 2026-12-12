<?php

namespace App\Support\Army;

use App\Enums\ArmySlot;
use App\Enums\CardCategory;
use App\Models\Deployment;
use App\Models\Mission;
use App\Models\TacticalCard;

/**
 * The army building rules (rulebook 9.1 and 9.2, plus faction card passives).
 *
 * The Vue builder enforces the same rules in resources/js/lib/armyRules.ts;
 * this class is the authority when a list is saved.
 */
final class ArmyValidator
{
    /**
     * @var array<string, list<string>>
     */
    private array $errors = [];

    /**
     * @return array<string, list<string>> Messages keyed by the request field they belong to.
     */
    public function validate(Roster $roster): array
    {
        $this->errors = [];

        $this->checkTacticalCards($roster);
        $this->checkUnits($roster);
        $this->checkSlots($roster);
        $this->checkScenario($roster);

        return $this->errors;
    }

    private function checkTacticalCards(Roster $roster): void
    {
        $faction = $roster->faction;

        foreach ($roster->tacticalCards->unique('id') as $card) {
            if (! $card->isAllowedFor($faction)) {
                $this->add('tactical_cards', "{$card->name} needs the {$card->missingTagFor($faction)} faction tag.");
            }

            if ($card->is_unique && $roster->tacticalCards->where('id', $card->id)->count() > 1) {
                $this->add('tactical_cards', "{$card->name} is Unique: only one copy is allowed.");
            }
        }

        foreach ([CardCategory::Creep, CardCategory::Virus] as $category) {
            $count = $roster->tacticalCards
                ->filter(fn (TacticalCard $card): bool => $card->category === $category)
                ->count();

            if ($faction->required_card_category === $category) {
                if ($count !== $faction->required_card_count) {
                    $this->add('tactical_cards', "{$faction->name} must include exactly {$faction->required_card_count} {$category->label()} card.");
                }
            } elseif ($count > 0) {
                $this->add('tactical_cards', "{$faction->name} cannot include {$category->label()} cards.");
            }
        }

        if ($roster->gasUsed() > $roster->scale->gasLimit()) {
            $this->add('tactical_cards', "Tactical cards cost {$roster->gasUsed()} vespene gas; the limit is {$roster->scale->gasLimit()}.");
        }
    }

    private function checkUnits(Roster $roster): void
    {
        $faction = $roster->faction;

        foreach ($roster->units as $index => $entry) {
            $unit = $entry->unit;

            if (! $unit->isAllowedFor($faction)) {
                $this->add("units.{$index}.unit", "{$unit->name} needs the {$unit->missingTagFor($faction)} faction tag.");
            }

            if ($entry->composition === null) {
                $this->add("units.{$index}.composition", "{$unit->name} has no such composition option.");
            }

            if ($entry->invalidUpgradeIds !== []) {
                $this->add("units.{$index}.upgrades", "{$unit->name} has no such upgrade.");
            }
        }

        foreach ($roster->units->groupBy(fn (RosterUnit $entry): int => $entry->unit->id) as $entries) {
            $unit = $entries->first()->unit;

            if ($unit->is_unique && $entries->count() > 1) {
                $this->add('units', "{$unit->name} is Unique: only one is allowed.");
            }
        }

        if ($roster->units->isEmpty()) {
            $this->add('units', 'Recruit at least one unit.');
        }

        if ($roster->mineralsUsed() > $roster->scale->mineralLimit()) {
            $this->add('units', "Units and upgrades cost {$roster->mineralsUsed()} minerals; the limit is {$roster->scale->mineralLimit()}.");
        }
    }

    private function checkSlots(Roster $roster): void
    {
        foreach (ArmySlot::cases() as $slot) {
            $used = $roster->slotsUsed($slot);
            $available = $roster->slotsAvailable($slot);

            if ($used > $available) {
                $this->add('units', "Units fill {$used} {$slot->value} slots; only {$available} are available.");
            }
        }
    }

    private function checkScenario(Roster $roster): void
    {
        if ($roster->missions->count() !== 2 || $roster->missions->unique('id')->count() !== 2) {
            $this->add('missions', 'Bring 2 different Mission cards.');
        }

        $roster->missions
            ->reject(fn (Mission $mission): bool => $mission->hasSide($roster->scale))
            ->each(fn (Mission $mission) => $this->add('missions', "{$mission->name} has no {$roster->scale->label()} side."));

        if ($roster->deployments->count() !== 2 || $roster->deployments->unique('id')->count() !== 2) {
            $this->add('deployments', 'Bring 2 different Deployment cards.');
        }

        $roster->deployments
            ->reject(fn (Deployment $deployment): bool => $deployment->scale === $roster->scale)
            ->each(fn (Deployment $deployment) => $this->add('deployments', "{$deployment->name} is a {$deployment->scale->label()} layout."));
    }

    private function add(string $field, string $message): void
    {
        $this->errors[$field][] = $message;
    }
}
