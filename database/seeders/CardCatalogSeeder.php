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
 * Unique flags, mission sides and deployment layouts.
 *
 * Safe to run again: records are matched on their slug and updated in place.
 */
class CardCatalogSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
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
            Faction::updateOrCreate(['slug' => $faction['slug']], $faction);
        }
    }

    private function seedTacticalCards(): void
    {
        foreach ($this->read('tactical_cards') as $card) {
            TacticalCard::updateOrCreate(['slug' => $card['slug']], $card);
        }
    }

    private function seedUnits(): void
    {
        foreach ($this->read('units') as $data) {
            $compositions = $data['compositions'];
            $upgrades = $data['upgrades'];
            unset($data['compositions'], $data['upgrades']);

            $unit = Unit::updateOrCreate(['slug' => $data['slug']], $data);

            foreach ($compositions as $position => $composition) {
                $unit->compositions()->updateOrCreate(['position' => $position], $composition);
            }
            $unit->compositions()->where('position', '>=', count($compositions))->delete();

            foreach ($upgrades as $position => $upgrade) {
                $unit->upgrades()->updateOrCreate(['position' => $position], $upgrade);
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
     * @return list<array<string, mixed>>
     */
    private function read(string $file): array
    {
        /** @var list<array<string, mixed>> */
        return File::json(database_path("data/{$file}.json"));
    }
}
