<?php

namespace Tests\Feature;

use App\Models\ArmyList;
use App\Models\Faction;
use App\Models\Unit;
use App\Models\User;
use Database\Seeders\CardCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HomeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CardCatalogSeeder::class);
    }

    public function test_the_homepage_shows_empty_stats_before_anyone_builds_an_army(): void
    {
        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Welcome')
                ->where('stats.commanders', 0)
                ->where('stats.armies', 0)
                ->where('stats.factions', [])
                ->where('stats.heroes', []));
    }

    public function test_the_homepage_counts_players_armies_factions_and_heroes(): void
    {
        $raiders = $this->armyWith('raynors-raiders', ['raynor', 'marine']);
        $this->armyWith('raynors-raiders', ['raynor', 'marine', 'marine'], user: $raiders->user)->share();
        $this->armyWith('zerg-swarm', ['zergling']);

        $this->get(route('home'))
            ->assertInertia(fn ($page) => $page
                ->where('stats.commanders', 2)
                ->where('stats.armies', 3)
                ->where('stats.shared', 1)
                ->where('stats.races', ['terran' => 2, 'zerg' => 1, 'protoss' => 0])
                ->where('stats.factions.0.name', "Raynor's Raiders")
                ->where('stats.factions.0.armies', 2)
                ->where('stats.factions.1.name', 'Zerg Swarm')
                ->where('stats.heroes.0.name', 'Jim Raynor')
                ->where('stats.heroes.0.armies', 2)
                // Two Marine units in one army count as one army.
                ->where('stats.units.0.name', 'Marine')
                ->where('stats.units.0.armies', 2));
    }

    /**
     * @param  list<string>  $units
     */
    private function armyWith(string $faction, array $units, ?User $user = null): ArmyList
    {
        $armyList = ArmyList::factory()->for($user ?? User::factory())->create([
            'faction_id' => Faction::query()->where('slug', $faction)->value('id'),
        ]);

        foreach ($units as $position => $slug) {
            $unit = Unit::query()->with('compositions')->where('slug', $slug)->sole();

            $armyList->units()->create([
                'unit_id' => $unit->id,
                'unit_composition_id' => $unit->compositions[0]->id,
                'position' => $position,
            ]);
        }

        return $armyList;
    }
}
