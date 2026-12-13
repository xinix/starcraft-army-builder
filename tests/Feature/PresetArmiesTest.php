<?php

namespace Tests\Feature;

use App\Models\Deployment;
use App\Models\Faction;
use App\Models\Mission;
use App\Models\TacticalCard;
use App\Models\Unit;
use Database\Seeders\CardCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class PresetArmiesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CardCatalogSeeder::class);
    }

    public function test_the_builder_gets_the_preset_armies(): void
    {
        $this->get(route('armies.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('catalog.presets', 6)
                ->where('catalog.presets.0.name', 'Terran Starter')
                ->where('catalog.presets.0.faction', 'terran-armed'));
    }

    public function test_every_preset_matches_the_card_catalog(): void
    {
        /** @var list<array{slug: string, faction: string, tactical_cards: list<string>, units: list<array{unit: string, models: int, upgrades: list<string>}>, missions: list<string>, deployments: list<string>}> $presets */
        $presets = File::json(database_path('data/preset_armies.json'));

        foreach ($presets as $preset) {
            $this->assertTrue(Faction::query()->where('slug', $preset['faction'])->exists(), $preset['slug']);
            $this->assertSame(count(array_unique($preset['tactical_cards'])), TacticalCard::query()->whereIn('slug', $preset['tactical_cards'])->count(), $preset['slug']);
            $this->assertSame(2, Mission::query()->whereIn('slug', $preset['missions'])->count(), $preset['slug']);
            $this->assertSame(2, Deployment::query()->whereIn('slug', $preset['deployments'])->count(), $preset['slug']);

            foreach ($preset['units'] as $entry) {
                $unit = Unit::query()->with(['compositions', 'upgrades'])->where('slug', $entry['unit'])->first();

                $this->assertNotNull($unit, "{$preset['slug']}: {$entry['unit']}");
                $this->assertTrue($unit->compositions->contains('models', $entry['models']), "{$preset['slug']}: {$entry['unit']} × {$entry['models']}");
                $this->assertEqualsCanonicalizing($entry['upgrades'], $unit->upgrades->whereIn('name', $entry['upgrades'])->pluck('name')->all(), "{$preset['slug']}: {$entry['unit']}");
            }
        }
    }
}
