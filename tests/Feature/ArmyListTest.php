<?php

namespace Tests\Feature;

use App\Models\ArmyList;
use App\Models\Faction;
use App\Models\Unit;
use App\Models\User;
use Database\Seeders\CardCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class ArmyListTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CardCatalogSeeder::class);
    }

    public function test_guests_can_open_the_builder(): void
    {
        $this->get(route('armies.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('armies/Builder')
                ->has('catalog.factions', 12)
                ->has('catalog.units', 45)
                ->where('armyList', null));
    }

    public function test_guests_cannot_save_a_list(): void
    {
        $this->post(route('armies.store'), $this->raynorsRaiders())
            ->assertRedirect(route('login'));
    }

    public function test_the_rulebook_example_army_can_be_saved(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('armies.store'), $this->raynorsRaiders())
            ->assertSessionHasNoErrors()
            ->assertRedirect();

        $armyList = ArmyList::query()->sole();

        $this->assertSame($user->id, $armyList->user_id);
        $this->assertSame(195, $armyList->gasUsed());
        $this->assertSame(1870, $armyList->mineralsUsed());
        $this->assertCount(6, $armyList->tacticalCards);
        $this->assertCount(9, $armyList->units);
        $this->assertCount(2, $armyList->units[0]->upgrades);
    }

    public function test_the_saved_list_loads_back_into_the_builder_unchanged(): void
    {
        $user = User::factory()->create();
        $payload = $this->raynorsRaiders();

        $this->actingAs($user)->post(route('armies.store'), $payload);

        $this->actingAs($user)
            ->get(route('armies.edit', ArmyList::query()->sole()))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('armies/Builder')
                ->where('armyList.faction', $payload['faction'])
                ->where('armyList.tactical_cards', $payload['tactical_cards'])
                ->where('armyList.units', $payload['units'])
                ->where('armyList.missions', $payload['missions'])
                ->where('armyList.deployments', $payload['deployments']));
    }

    public function test_gas_above_the_limit_is_rejected(): void
    {
        $payload = $this->raynorsRaiders();
        $payload['tactical_cards'][] = 'barracks';

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasErrors(['tactical_cards' => 'Tactical cards cost 225 vespene gas; the limit is 200.']);
    }

    public function test_unique_tactical_cards_cannot_be_taken_twice(): void
    {
        $payload = $this->raynorsRaiders();
        $payload['tactical_cards'] = ['academy', 'academy'];

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasErrors(['tactical_cards' => 'Academy is Unique: only one copy is allowed.']);
    }

    public function test_cards_need_every_tag_of_the_faction(): void
    {
        $payload = $this->raynorsRaiders();
        $payload['faction'] = 'terran-armed';
        $payload['units'][] = $this->unit('rr-marine');

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasErrors(['units.9.unit' => "Raynor's Raiders (Marine) needs the Raynor's Raiders faction tag."]);
    }

    public function test_stukovs_forces_can_take_terran_ground_and_mechanical_units(): void
    {
        $payload = $this->stukovsForces();

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasNoErrors();

        $this->assertSame(['stukov', 'goliath', 'siege-tank'], ArmyList::query()->sole()->units->map(fn ($entry) => $entry->unit->slug)->all());
    }

    public function test_stukovs_forces_cannot_take_other_terran_units(): void
    {
        $payload = $this->stukovsForces();
        $payload['units'][] = $this->unit('marine');
        $payload['units'][] = $this->unit('raven');

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasErrors([
                'units.3.unit' => 'Marine needs the Terran faction tag.',
                'units.4.unit' => 'Raven needs the Terran faction tag.',
            ]);
    }

    public function test_other_zerg_factions_cannot_take_terran_mechanical_units(): void
    {
        $payload = $this->stukovsForces();
        $payload['faction'] = 'zerg-swarm';
        $payload['tactical_cards'] = ['hydra-den', 'accel-creep'];
        $payload['units'] = [$this->unit('goliath')];

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasErrors(['units.0.unit' => 'Goliath needs the Terran faction tag.']);
    }

    public function test_allied_units_gain_the_infested_combat_tag(): void
    {
        $stukov = Faction::query()->where('slug', 'stukovs-forces')->sole();
        $goliath = Unit::query()->where('slug', 'goliath')->sole();

        $this->assertSame(['Armoured', 'Mechanical', 'Ground', 'Infested'], $stukov->combatTagsFor($goliath));
        $this->assertSame(['Armoured', 'Mechanical', 'Ground'], Faction::query()->where('slug', 'raynors-raiders')->sole()->combatTagsFor($goliath));
    }

    public function test_units_must_fit_their_army_slots(): void
    {
        $payload = $this->raynorsRaiders();
        $payload['tactical_cards'] = ['barracks', 'factory', 'academy'];

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasErrors(['units' => 'Units fill 8 core slots; only 4 are available.']);
    }

    public function test_zerg_swarm_factions_must_take_exactly_one_creep_card(): void
    {
        $payload = [
            'name' => 'Swarm',
            'faction' => 'kerrigans-swarm',
            'scale' => 'skirmish',
            'tactical_cards' => ['evo', 'spawning-pool'],
            'units' => [$this->unit('zergling'), $this->unit('kerrigan')],
            'missions' => ['supply-drop', 'frontlines'],
            'deployments' => ['agria-valley', 'dirt-side'],
        ];

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasErrors(['tactical_cards' => "Kerrigan's Swarm must include exactly 1 Creep card."]);

        $payload['tactical_cards'][] = 'malig-creep';

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasNoErrors();
    }

    public function test_deployments_must_match_the_engagement_scale(): void
    {
        $payload = $this->raynorsRaiders();
        $payload['deployments'] = ['acropolis', 'dirt-side'];

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasErrors(['deployments' => 'Dirt Side is a Skirmish layout.']);
    }

    public function test_exactly_two_missions_are_required(): void
    {
        $payload = $this->raynorsRaiders();
        $payload['missions'] = ['supply-drop'];

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $payload)
            ->assertSessionHasErrors(['missions' => 'Bring 2 different Mission cards.']);
    }

    public function test_users_cannot_open_or_change_someone_elses_list(): void
    {
        $owner = User::factory()->create();
        $this->actingAs($owner)->post(route('armies.store'), $this->raynorsRaiders());
        $armyList = ArmyList::query()->sole();

        $intruder = User::factory()->create();

        $this->actingAs($intruder)->get(route('armies.edit', $armyList))->assertForbidden();
        $this->actingAs($intruder)->put(route('armies.update', $armyList), $this->raynorsRaiders())->assertForbidden();
        $this->actingAs($intruder)->delete(route('armies.destroy', $armyList))->assertForbidden();
    }

    public function test_a_list_can_be_updated_and_deleted(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('armies.store'), $this->raynorsRaiders());
        $armyList = ArmyList::query()->sole();

        $payload = $this->raynorsRaiders();
        $payload['name'] = 'Smaller raid';
        array_pop($payload['units']);

        $this->actingAs($user)
            ->put(route('armies.update', $armyList), $payload)
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('armies.edit', $armyList));

        $armyList->refresh();
        $this->assertSame('Smaller raid', $armyList->name);
        $this->assertCount(8, $armyList->units);

        $this->actingAs($user)
            ->from(route('armies.edit', $armyList))
            ->delete(route('armies.destroy', $armyList))
            ->assertRedirect(route('armies.create'));

        $this->assertModelMissing($armyList);
    }

    public function test_deleting_another_list_returns_to_the_open_one(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('armies.store'), $this->raynorsRaiders());
        $this->actingAs($user)->post(route('armies.store'), $this->raynorsRaiders());
        [$open, $other] = ArmyList::query()->orderBy('id')->get()->all();

        $this->actingAs($user)
            ->from(route('armies.edit', $open))
            ->delete(route('armies.destroy', $other))
            ->assertRedirect(route('armies.edit', $open));
    }

    public function test_saved_lists_load_into_the_builder_only_when_asked(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('armies.store'), $this->raynorsRaiders());

        $this->actingAs($user)
            ->get(route('armies.create'))
            ->assertInertia(fn ($page) => $page
                ->missing('armyLists')
                ->reloadOnly('armyLists', fn ($reload) => $reload
                    ->has('armyLists', 1)
                    ->where('armyLists.0.minerals.used', 1870)
                    ->where('armyLists.0.is_valid', true)));
    }

    public function test_users_cannot_save_more_lists_than_the_limit(): void
    {
        config(['armies.max_per_user' => 2]);
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('armies.store'), $this->raynorsRaiders())->assertSessionHasNoErrors();
        $this->actingAs($user)->post(route('armies.store'), $this->raynorsRaiders())->assertSessionHasNoErrors();

        $this->actingAs($user)
            ->post(route('armies.store'), $this->raynorsRaiders())
            ->assertSessionHasErrors(['armies' => 'You can save up to 2 armies. Delete one first.']);

        $this->assertSame(2, ArmyList::query()->count());
    }

    public function test_lists_at_the_limit_can_still_be_updated(): void
    {
        config(['armies.max_per_user' => 1]);
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('armies.store'), $this->raynorsRaiders());
        $armyList = ArmyList::query()->sole();

        $payload = $this->raynorsRaiders();
        $payload['name'] = 'Renamed';

        $this->actingAs($user)
            ->put(route('armies.update', $armyList), $payload)
            ->assertSessionHasNoErrors();

        $this->assertSame('Renamed', $armyList->refresh()->name);
    }

    public function test_a_list_can_be_duplicated(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('armies.store'), $this->raynorsRaiders());
        $original = ArmyList::query()->sole();
        $original->share();

        $this->actingAs($user)
            ->from(route('armies.edit', $original))
            ->post(route('armies.duplicate', $original))
            ->assertRedirect(route('armies.edit', $original));

        $copy = ArmyList::query()->whereKeyNot($original->id)->sole();

        $this->assertSame($user->id, $copy->user_id);
        $this->assertSame($original->name.' (copy)', $copy->name);
        $this->assertNull($copy->share_token);
        $this->assertSame($original->gasUsed(), $copy->gasUsed());
        $this->assertSame($original->mineralsUsed(), $copy->mineralsUsed());
        $this->assertSame(
            $original->units->map(fn ($u) => [$u->unit_id, $u->unit_composition_id, $u->upgrades->pluck('id')->all()])->all(),
            $copy->units->map(fn ($u) => [$u->unit_id, $u->unit_composition_id, $u->upgrades->pluck('id')->all()])->all(),
        );
        $this->assertEquals($original->missions->pluck('id'), $copy->missions->pluck('id'));
        $this->assertEquals($original->deployments->pluck('id'), $copy->deployments->pluck('id'));
    }

    public function test_duplicating_respects_the_limit_and_ownership(): void
    {
        config(['armies.max_per_user' => 1]);
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('armies.store'), $this->raynorsRaiders());
        $armyList = ArmyList::query()->sole();

        $this->actingAs($user)->post(route('armies.duplicate', $armyList));
        $this->actingAs(User::factory()->create())->post(route('armies.duplicate', $armyList))->assertForbidden();

        $this->assertSame(1, ArmyList::query()->count());
    }

    public function test_the_limit_counts_per_user(): void
    {
        config(['armies.max_per_user' => 1]);

        $this->actingAs(User::factory()->create())->post(route('armies.store'), $this->raynorsRaiders());

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $this->raynorsRaiders())
            ->assertSessionHasNoErrors();
    }

    public function test_valid_preset_armies_can_be_saved(): void
    {
        // The Protoss Starter fields two Stalkers with the same upgrades: allowed, as they are different units.
        $presets = collect(File::json(database_path('data/preset_armies.json')))
            ->whereIn('slug', ['zerg-starter', 'zerg-founders', 'protoss-starter']);

        $user = User::factory()->create();

        foreach ($presets as $preset) {
            $this->actingAs($user)
                ->post(route('armies.store'), [
                    ...$preset,
                    'units' => array_map(fn (array $entry) => $this->unit($entry['unit'], $this->composition($entry['unit'], $entry['models']), $entry['upgrades']), $preset['units']),
                ])
                ->assertSessionHasNoErrors();
        }

        $this->assertSame(3, $user->armyLists()->count());
    }

    public function test_a_unit_cannot_buy_the_same_upgrade_twice(): void
    {
        $army = $this->raynorsRaiders();
        $army['units'][0]['upgrades'][] = $army['units'][0]['upgrades'][0];

        $this->actingAs(User::factory()->create())
            ->post(route('armies.store'), $army)
            ->assertSessionHasErrors('units.0.upgrades');
    }

    public function test_the_dashboard_sends_users_to_the_homepage(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('dashboard'))
            ->assertRedirect(route('home'));
    }

    /**
     * Stukov with a Goliath and a Siege Tank let in by Ashes of the UED.
     *
     * @return array<string, mixed>
     */
    private function stukovsForces(): array
    {
        return [
            'name' => 'Ashes of the UED',
            'faction' => 'stukovs-forces',
            'scale' => 'skirmish',
            'tactical_cards' => ['heal-path', 'hydra-den'],
            'units' => [$this->unit('stukov'), $this->unit('goliath'), $this->unit('siege-tank')],
            'missions' => ['supply-drop', 'frontlines'],
            'deployments' => ['agria-valley', 'dirt-side'],
        ];
    }

    /**
     * The Raynor's Raiders army from the rulebook army building example (p. 75), with Cost Table 11.2026 prices.
     *
     * @return array<string, mixed>
     */
    private function raynorsRaiders(): array
    {
        return [
            'name' => "Raynor's Raiders",
            'faction' => 'raynors-raiders',
            'scale' => 'standard',
            'tactical_cards' => ['barracks', 'barracks-proxy', 'factory', 'orbital-command', 'academy', 'engineering-bay'],
            'units' => [
                $this->unit('marine', 1, ['Combat Shield', 'Grenades – Frag']),
                $this->unit('marine', 1),
                $this->unit('marine', 0, ['AGG-12', 'Rocket Launcher']),
                $this->unit('marauder', 1),
                $this->unit('marauder', 0),
                $this->unit('raynor'),
                $this->unit('medic', 0, ['Stabilizer Medpacks']),
                $this->unit('medic'),
                $this->unit('goliath'),
            ],
            'missions' => ['supply-drop', 'gather'],
            'deployments' => ['acropolis', 'proving-grounds'],
        ];
    }

    /**
     * Position of the composition with this many models.
     */
    private function composition(string $slug, int $models): int
    {
        $index = Unit::query()->with('compositions')->where('slug', $slug)->sole()
            ->compositions->search(fn ($composition) => $composition->models === $models);

        $this->assertIsInt($index, "{$slug} has no {$models}-model composition");

        return $index;
    }

    /**
     * @param  list<string>  $upgrades
     * @return array{unit: string, composition: int, upgrades: list<int>}
     */
    private function unit(string $slug, int $composition = 0, array $upgrades = []): array
    {
        $unit = Unit::query()->with(['compositions', 'upgrades'])->where('slug', $slug)->sole();

        return [
            'unit' => $slug,
            'composition' => $unit->compositions[$composition]->id,
            'upgrades' => $unit->upgrades->whereIn('name', $upgrades)->values()->modelKeys(),
        ];
    }
}
