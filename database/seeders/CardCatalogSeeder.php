<?php

namespace Database\Seeders;

use App\Models\Deployment;
use App\Models\Faction;
use App\Models\Mission;
use App\Models\TacticalCard;
use App\Models\Unit;
use App\Support\Army\CardCatalog;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

/**
 * Loads the card catalog from database/data/*.json.
 *
 * Sources: Archon cost table (24.11.2026) for minerals, gas, compositions and upgrades;
 * Archon P2P card sheets (Terran W1-W4, Zerg W1-W4, Protoss W1-W4) for slots, tags,
 * Unique flags, mission sides and deployment layouts; stat cards in unit_profiles.json come from
 * the same card sheets.
 *
 * Safe to run again: records are matched on their slug and updated in place.
 */
class CardCatalogSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    /**
     * Stat cards keyed by unit slug, the token cards, and which unit, faction or tactical card brings which token.
     *
     * @var array{units: array<string, array<string, mixed>>, tokens: array<string, array<string, mixed>>, links: array<string, array<string, list<string>>>}
     */
    private array $profiles;

    public function run(): void
    {
        /** @var array{units: array<string, array<string, mixed>>, tokens: array<string, array<string, mixed>>, links: array<string, array<string, list<string>>>} $profiles */
        $profiles = File::json(database_path('data/unit_profiles.json'));
        $this->profiles = $profiles;

        DB::transaction(function (): void {
            $this->seedFactions();
            $this->seedTacticalCards();
            $this->seedUnits();
            $this->seedMissions();
            $this->seedDeployments();
        });

        CardCatalog::forget();
    }

    private function seedFactions(): void
    {
        foreach ($this->read('factions') as $faction) {
            Faction::updateOrCreate(['slug' => $faction['slug']], [...$faction, 'tokens' => $this->tokensFor('factions', $faction['slug'])]);
        }
    }

    private function seedTacticalCards(): void
    {
        foreach ($this->read('tactical_cards') as $card) {
            TacticalCard::updateOrCreate(['slug' => $card['slug']], [...$card, 'tokens' => $this->tokensFor('tactical_cards', $card['slug'])]);
        }
    }

    private function seedUnits(): void
    {
        foreach ($this->read('units') as $data) {
            $compositions = $data['compositions'];
            $upgrades = $data['upgrades'];
            unset($data['compositions'], $data['upgrades']);

            $profile = $this->profiles['units'][$data['slug']] ?? null;
            $upgradeProfiles = $profile['upgrades'] ?? [];

            if ($profile !== null) {
                unset($profile['upgrades']);
                $profile['tokens'] = $this->tokensFor('units', $data['slug']);
            }

            $unit = Unit::updateOrCreate(['slug' => $data['slug']], [...$data, 'profile' => $profile]);

            foreach ($compositions as $position => $composition) {
                $unit->compositions()->updateOrCreate(['position' => $position], $composition);
            }
            $unit->compositions()->where('position', '>=', count($compositions))->delete();

            foreach ($upgrades as $position => $upgrade) {
                $unit->upgrades()->updateOrCreate(['position' => $position], [...$upgrade, 'profile' => $upgradeProfiles[$upgrade['name']] ?? null]);
            }
            $unit->upgrades()->where('position', '>=', count($upgrades))->delete();
        }
    }

    private function seedMissions(): void
    {
        foreach ($this->read('missions') as $mission) {
            Mission::updateOrCreate(['slug' => $mission['slug']], $mission);
        }
    }

    private function seedDeployments(): void
    {
        foreach ($this->read('deployments') as $deployment) {
            Deployment::updateOrCreate(['slug' => $deployment['slug']], $deployment);
        }
    }

    /**
     * @return list<array<string, mixed>>|null
     */
    private function tokensFor(string $group, string $slug): ?array
    {
        $tokens = $this->profiles['links'][$group][$slug] ?? [];

        return $tokens === [] ? null : array_map(fn (string $token): array => ['slug' => $token, ...$this->profiles['tokens'][$token]], $tokens);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function read(string $file): array
    {
        /** @var list<array<string, mixed>> */
        return File::json(database_path("data/{$file}.json"));
    }
}
