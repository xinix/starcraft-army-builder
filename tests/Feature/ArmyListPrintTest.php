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
                ->where('sheet.tokens.0.sources', ["Raynor's Raiders"])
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

    public function test_a_guest_can_print_an_unsaved_army(): void
    {
        $this->get(route('armies.draft.print', ['army' => $this->encode($this->raidersDraft())]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('armies/Print')
                ->where('sheet.name', 'Mar Sara Militia')
                ->where('sheet.author', '')
                ->where('sheet.updated_at', null)
                ->where('sheet.share_url', null)
                ->where('sheet.faction.name', "Raynor's Raiders")
                ->where('sheet.tactical_cards.0.name', 'Orbital Command')
                ->where('sheet.units.0.name', 'Marine')
                ->where('sheet.units.0.models', 6)
                ->where('sheet.units.0.upgrades.0.name', 'AGG-12')
                ->where('sheet.units.0.mineral_cost', 180)
                ->where('sheet.tokens.0.sources', ["Raynor's Raiders"])
                ->where('backUrl', route('armies.create')));

        $this->assertSame(0, ArmyList::query()->count());
    }

    public function test_a_signed_in_user_prints_an_unsaved_army_under_their_name(): void
    {
        $user = User::factory()->create(['name' => 'Jim Raynor']);

        $this->actingAs($user)
            ->get(route('armies.draft.print', ['army' => $this->encode([...$this->raidersDraft(), 'name' => ''])]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('sheet.name', 'Unsaved army')
                ->where('sheet.author', 'Jim Raynor'));

        $this->assertSame(0, $user->armyLists()->count());
    }

    public function test_an_unsaved_army_with_a_size_from_another_card_does_not_print(): void
    {
        $draft = $this->raidersDraft();
        $draft['units'][0]['composition'] = Unit::query()->with('compositions')->where('slug', 'marauder')->sole()->compositions[0]->id;

        $this->get(route('armies.draft.print', ['army' => $this->encode($draft)]))
            ->assertSessionHasErrors('units.0');
    }

    public function test_a_broken_print_link_does_not_print(): void
    {
        $this->get(route('armies.draft.print', ['army' => 'not-an-army']))
            ->assertSessionHasErrors('faction');
    }

    /**
     * The same army as raidersList(), as the builder sends it.
     *
     * @return array<string, mixed>
     */
    private function raidersDraft(): array
    {
        $marine = Unit::query()->with(['compositions', 'upgrades'])->where('slug', 'marine')->sole();

        return [
            'name' => 'Mar Sara Militia',
            'faction' => 'raynors-raiders',
            'scale' => 'skirmish',
            'tactical_cards' => ['orbital-command'],
            'units' => [[
                'unit' => 'marine',
                'composition' => $marine->compositions[0]->id,
                'upgrades' => [$marine->upgrades->firstWhere('name', 'AGG-12')?->id],
            ]],
            'missions' => [],
            'deployments' => [],
        ];
    }

    /**
     * @param  array<string, mixed>  $draft
     */
    private function encode(array $draft): string
    {
        return rtrim(strtr(base64_encode((string) json_encode($draft)), '+/', '-_'), '=');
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
