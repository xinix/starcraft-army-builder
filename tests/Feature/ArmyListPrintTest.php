<?php

namespace Tests\Feature;

use App\Models\ArmyList;
use App\Models\Faction;
use App\Models\TacticalCard;
use App\Models\Unit;
use App\Models\UnitUpgrade;
use App\Models\User;
use Database\Seeders\CardCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ArmyListPrintTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CardCatalogSeeder::class);
    }

    public function test_every_unit_and_upgrade_has_a_stat_card(): void
    {
        $this->assertSame(0, Unit::query()->whereNull('profile')->count());
        $this->assertSame(0, UnitUpgrade::query()->whereNull('profile')->count());

        $marine = Unit::query()->where('slug', 'marine')->sole();

        $this->assertSame(
            ['speed' => '4/7', 'armour' => '5+', 'evade' => '5+', 'hit_points' => '2', 'size' => '2'],
            $marine->profile['stats'] ?? null,
        );
    }

    public function test_the_owner_can_print_a_list(): void
    {
        $armyList = $this->raidersList();

        $this->actingAs($armyList->user)
            ->get(route('armies.print', $armyList))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('armies/Print')
                ->where('sheet.name', 'Mar Sara Militia')
                ->where('sheet.faction.name', "Raynor's Raiders")
                ->where('sheet.tactical_cards.0.name', 'Orbital Command')
                ->where('sheet.units.0.name', 'Marine')
                ->where('sheet.units.0.models', 6)
                ->where('sheet.units.0.upgrades.0.name', 'AGG-12')
                ->where('sheet.units.0.upgrades.0.profile.weapons.0.name', 'AGG-12')
                ->where('sheet.units.0.profile.stats.speed', '4/7')
                ->where('sheet.units.0.mineral_cost', 180)
                ->where('sheet.tokens.0.name', 'Point Defense Drone')
                ->where('sheet.tokens.0.sources', ['Orbital Command'])
                ->where('backUrl', route('armies.edit', $armyList)));
    }

    public function test_other_users_cannot_print_a_private_list(): void
    {
        $armyList = $this->raidersList();

        $this->actingAs(User::factory()->create())
            ->get(route('armies.print', $armyList))
            ->assertForbidden();
    }

    public function test_guests_cannot_print_a_private_list(): void
    {
        $this->get(route('armies.print', $this->raidersList()))->assertRedirect(route('login'));
    }

    public function test_anyone_with_the_link_can_print_a_shared_list(): void
    {
        $armyList = $this->raidersList();
        $armyList->share();

        $this->get($armyList->shareUrl())
            ->assertInertia(fn ($page) => $page
                ->where('shared.print_url', route('armies.shared.print', $armyList->share_token)));

        $this->get(route('armies.shared.print', $armyList->share_token))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('armies/Print')
                ->where('sheet.name', 'Mar Sara Militia')
                ->where('sheet.share_url', $armyList->shareUrl())
                ->where('backUrl', $armyList->shareUrl()));

        $token = $armyList->share_token;
        $armyList->stopSharing();

        $this->get(route('armies.shared.print', $token))->assertNotFound();
    }

    private function raidersList(): ArmyList
    {
        $armyList = ArmyList::factory()->create([
            'name' => 'Mar Sara Militia',
            'faction_id' => Faction::query()->where('slug', 'raynors-raiders')->value('id'),
        ]);

        $armyList->tacticalCards()->attach(TacticalCard::query()->where('slug', 'orbital-command')->value('id'));

        $marine = Unit::query()->with(['compositions', 'upgrades'])->where('slug', 'marine')->sole();

        $entry = $armyList->units()->create([
            'unit_id' => $marine->id,
            'unit_composition_id' => $marine->compositions[0]->id,
            'position' => 0,
        ]);
        $entry->upgrades()->attach($marine->upgrades->firstWhere('name', 'AGG-12'));

        return $armyList;
    }
}
