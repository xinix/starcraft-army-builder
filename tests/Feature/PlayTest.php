<?php

namespace Tests\Feature;

use App\Models\ArmyList;
use App\Models\Deployment;
use App\Models\Faction;
use App\Models\Mission;
use App\Models\TacticalCard;
use App\Models\Unit;
use App\Models\User;
use Database\Seeders\CardCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class PlayTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CardCatalogSeeder::class);
    }

    public function test_the_supply_brackets_match_every_size_a_unit_can_have(): void
    {
        foreach (Unit::query()->with('compositions')->get() as $unit) {
            $brackets = collect($unit->profile['supply_brackets'] ?? []);

            foreach ($unit->compositions as $composition) {
                $bracket = $brackets->first(fn (array $bracket): bool => $composition->models <= $bracket[0]);

                $this->assertSame($composition->supply, $bracket[1] ?? null, "{$unit->name} with {$composition->models} models");
            }

            $this->assertSame($unit->compositions->max('models'), $brackets->last()[0] ?? null, $unit->name);
        }
    }

    public function test_the_play_page_opens_without_an_army_or_an_account(): void
    {
        $this->get(route('play'))
            ->assertOk()
            ->assertSee('/play.webmanifest', false)
            ->assertInertia(fn ($page) => $page
                ->component('armies/Play')
                ->where('army', null)
                ->has('missions', 8)
                ->has('missions.0.sides.standard')
                ->has('deployments', 16));
    }

    public function test_the_owner_plays_a_saved_list(): void
    {
        $armyList = $this->stukovsList();

        $this->actingAs($armyList->user)
            ->get(route('armies.play', $armyList))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('armies/Play')
                ->where('army.key', "list-{$armyList->id}")
                ->where('army.scale', 'skirmish')
                ->where('army.faction.slug', 'stukovs-forces')
                ->has('army.faction.abilities', 3)
                ->where('army.tactical_cards.0.slug', 'cocoon')
                ->where('army.tactical_cards.0.abilities.0.name', 'Spawn Larva')
                ->where('army.units.0.slug', 'corpser')
                ->where('army.units.0.profile.supply_brackets', [[1, 0], [3, 1]])
                ->where('army.missions', ['gather'])
                ->where('army.deployments', ['agria-valley'])
                // The faction's turret, the Corpser's Roachlings and what the Cocoon can morph into.
                ->where('army.tokens.0.slug', 'infested-missile-turret')
                ->where('army.tokens.1.slug', 'roachling')
                ->where('army.tokens.2.slug', 'ravager')
                ->where('army.tokens.2.sources', ['Cocoon'])
                ->where('backUrl', route('armies.edit', $armyList)));
    }

    public function test_someone_elses_list_does_not_open(): void
    {
        $armyList = $this->stukovsList();

        $this->get(route('armies.play', $armyList))->assertRedirect(route('login'));
        $this->actingAs(User::factory()->create())->get(route('armies.play', $armyList))->assertForbidden();
    }

    public function test_anyone_plays_a_shared_list_until_sharing_stops(): void
    {
        $armyList = $this->stukovsList();
        $armyList->forceFill(['share_token' => 'abcdefghijkl'])->save();
        $url = route('armies.shared.play', 'abcdefghijkl');

        $this->get($url)
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('army.key', "list-{$armyList->id}")
                ->where('backUrl', $armyList->shareUrl()));

        $armyList->forceFill(['share_token' => null])->save();
        $this->get($url)->assertNotFound();
    }

    public function test_a_guest_plays_every_preset_without_saving_it(): void
    {
        /** @var list<array{name: string, faction: string, scale: string, tactical_cards: list<string>, units: list<array{unit: string, models: int, upgrades: list<string>}>, missions: list<string>, deployments: list<string>}> $presets */
        $presets = File::json(database_path('data/preset_armies.json'));

        foreach ($presets as $preset) {
            $army = [...$preset, 'units' => array_map(function (array $entry): array {
                $unit = Unit::query()->with(['compositions', 'upgrades'])->where('slug', $entry['unit'])->sole();

                return [
                    'unit' => $unit->slug,
                    'composition' => $unit->compositions->firstWhere('models', $entry['models'])?->id,
                    'upgrades' => $unit->upgrades->whereIn('name', $entry['upgrades'])->pluck('id')->all(),
                ];
            }, $preset['units'])];

            $this->get(route('armies.draft.play', ['army' => rtrim(strtr(base64_encode((string) json_encode($army)), '+/', '-_'), '=')]))
                ->assertOk()
                ->assertInertia(fn ($page) => $page
                    ->where('army.key', 'draft')
                    ->where('army.name', $preset['name'])
                    ->has('army.units', count($preset['units']))
                    ->where('army.missions', $preset['missions']));
        }

        $this->assertSame(0, ArmyList::query()->count());
    }

    public function test_a_shared_army_kept_on_the_device_is_stored_as_the_original_list(): void
    {
        $army = ['faction' => 'stukovs-forces', 'scale' => 'skirmish', 'tactical_cards' => [], 'units' => [], 'missions' => [], 'deployments' => []];

        $this->get(route('armies.draft.play', ['army' => base64_encode((string) json_encode($army)), 'list' => 12]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('army.key', 'list-12'));
    }

    public function test_a_broken_link_does_not_open(): void
    {
        $this->get(route('armies.draft.play', ['army' => 'not-an-army']))->assertSessionHasErrors('faction');
    }

    private function stukovsList(): ArmyList
    {
        $armyList = ArmyList::factory()->create([
            'faction_id' => Faction::query()->where('slug', 'stukovs-forces')->value('id'),
            'scale' => 'skirmish',
        ]);
        $corpser = Unit::query()->with('compositions')->where('slug', 'corpser')->sole();

        $armyList->tacticalCards()->attach(TacticalCard::query()->where('slug', 'cocoon')->value('id'));
        $armyList->missions()->attach(Mission::query()->where('slug', 'gather')->value('id'));
        $armyList->deployments()->attach(Deployment::query()->where('slug', 'agria-valley')->value('id'));
        $armyList->units()->create([
            'unit_id' => $corpser->id,
            'unit_composition_id' => $corpser->compositions[0]->id,
            'position' => 0,
        ]);

        return $armyList;
    }
}
