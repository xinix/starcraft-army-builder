<?php

namespace Tests\Feature;

use App\Support\Army\CardCatalog;
use Database\Seeders\CardCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CardAbilitiesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CardCatalogSeeder::class);
    }

    public function test_every_tactical_and_faction_card_has_its_printed_abilities(): void
    {
        $catalog = (new CardCatalog)->toArray();

        foreach ([...$catalog['tactical_cards'], ...$catalog['factions']] as $card) {
            $this->assertNotEmpty($card['abilities'], "{$card['slug']} has no abilities");

            foreach ($card['abilities'] as $ability) {
                $this->assertContains($ability['phase'], ['Any', 'Movement', 'Assault', 'Combat'], $card['slug']);
                $this->assertContains($ability['type'], ['Active', 'Passive', 'Reaction'], $card['slug']);
                $this->assertNotSame('', $ability['name']);
                $this->assertNotSame('', $ability['text']);
            }
        }
    }

    public function test_units_and_upgrades_carry_their_stat_card_abilities(): void
    {
        $units = collect((new CardCatalog)->toArray()['units'])->keyBy('slug');

        $this->assertSame(
            ['phase' => 'Movement', 'name' => 'Stimpack', 'type' => 'Active', 'cost' => '1 CP'],
            collect($units['marine']['abilities'][0])->except('text')->all(),
        );

        $shield = collect($units['marine']['upgrades'])->firstWhere('name', 'Combat Shield');
        $this->assertSame('Combat Shield', $shield['abilities'][0]['name']);
        $this->assertSame('Movement', $shield['abilities'][0]['phase']);
    }

    public function test_every_unit_has_its_printed_combat_tags(): void
    {
        $units = collect((new CardCatalog)->toArray()['units'])->keyBy('slug');

        foreach ($units as $slug => $unit) {
            $this->assertNotEmpty($unit['combat_tags'], "{$slug} has no combat tags");
        }

        $this->assertSame(['Armoured', 'Biological', 'Psionic', 'Ground'], $units['queen']['combat_tags']);
        $this->assertSame(['Light', 'Mechanical', 'Psionic', 'Ground'], $units['sentry']['combat_tags']);
    }
}
