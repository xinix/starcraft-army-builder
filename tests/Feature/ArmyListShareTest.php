<?php

namespace Tests\Feature;

use App\Models\ArmyList;
use App\Models\TacticalCard;
use App\Models\Unit;
use App\Models\User;
use Database\Seeders\CardCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ArmyListShareTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CardCatalogSeeder::class);
    }

    public function test_lists_are_private_until_shared(): void
    {
        $armyList = ArmyList::factory()->create();

        $this->assertNull($armyList->share_token);
        $this->assertNull($armyList->shareUrl());
    }

    public function test_the_owner_can_create_a_public_link(): void
    {
        $armyList = ArmyList::factory()->create();

        $this->actingAs($armyList->user)
            ->post(route('armies.share.store', $armyList))
            ->assertRedirect();

        $token = $armyList->refresh()->share_token;

        $this->assertNotNull($token);
        $this->assertSame(24, strlen($token));

        // Sharing again keeps the same link.
        $this->actingAs($armyList->user)->post(route('armies.share.store', $armyList));
        $this->assertSame($token, $armyList->refresh()->share_token);
    }

    public function test_anyone_with_the_link_can_view_the_list(): void
    {
        $armyList = ArmyList::factory()->create(['name' => 'Raid on Mar Sara']);
        $armyList->share();

        $this->get($armyList->shareUrl())
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('armies/Shared')
                ->where('armyList.name', 'Raid on Mar Sara')
                ->where('shared.author', $armyList->user->name)
                ->where('shared.url', $armyList->shareUrl())
                ->has('catalog.factions'));
    }

    public function test_the_link_has_a_qr_code(): void
    {
        $armyList = ArmyList::factory()->create();
        $armyList->share();

        $response = $this->get(route('armies.shared.qr', $armyList->share_token))
            ->assertOk()
            ->assertHeader('Content-Type', 'image/svg+xml');

        $this->assertStringContainsString('<svg', (string) $response->getContent());
    }

    public function test_a_revoked_link_stops_working(): void
    {
        $armyList = ArmyList::factory()->create();
        $armyList->share();
        $url = $armyList->shareUrl();

        $this->actingAs($armyList->user)
            ->delete(route('armies.share.destroy', $armyList))
            ->assertRedirect();

        $this->assertNull($armyList->refresh()->share_token);
        $this->get((string) $url)->assertNotFound();
    }

    public function test_unknown_links_return_not_found(): void
    {
        $this->get(route('armies.shared', 'not-a-real-token'))->assertNotFound();
    }

    public function test_only_the_owner_can_share_or_unshare(): void
    {
        $armyList = ArmyList::factory()->create();
        $intruder = User::factory()->create();

        $this->actingAs($intruder)->post(route('armies.share.store', $armyList))->assertForbidden();
        $this->actingAs($intruder)->delete(route('armies.share.destroy', $armyList))->assertForbidden();
        $this->assertNull($armyList->refresh()->share_token);
    }

    public function test_a_visitor_with_an_account_can_add_a_shared_list_to_their_armies(): void
    {
        $armyList = ArmyList::factory()->create(['name' => 'Raid on Mar Sara']);
        $unit = Unit::query()->with(['compositions', 'upgrades'])->whereHas('upgrades')->firstOrFail();
        $armyList->tacticalCards()->attach(TacticalCard::query()->limit(2)->pluck('id')->all());
        $armyList->units()
            ->create(['unit_id' => $unit->id, 'unit_composition_id' => $unit->compositions[0]->id, 'position' => 0])
            ->upgrades()
            ->attach($unit->upgrades[0]->id);
        $armyList->share();
        $visitor = User::factory()->create();

        $this->actingAs($visitor)
            ->post(route('armies.shared.copy', $armyList->share_token))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $copy = $visitor->armyLists()->sole();

        $this->assertSame('Raid on Mar Sara', $copy->name);
        $this->assertNull($copy->share_token);
        $this->assertSame($armyList->faction_id, $copy->faction_id);
        $this->assertCount(2, $copy->tacticalCards);
        $this->assertSame($unit->id, $copy->units->sole()->unit_id);
        $this->assertSame([$unit->upgrades[0]->id], $copy->units->sole()->upgrades->modelKeys());

        // The copy stays when the original is no longer shared.
        $armyList->stopSharing();
        $this->assertTrue($copy->fresh()?->exists);
    }

    public function test_adding_a_shared_list_respects_the_list_limit(): void
    {
        config(['armies.max_per_user' => 1]);
        $armyList = ArmyList::factory()->create();
        $armyList->share();
        $visitor = ArmyList::factory()->create()->user;

        $this->actingAs($visitor)
            ->post(route('armies.shared.copy', $armyList->share_token))
            ->assertSessionHasErrors('armies');

        $this->assertSame(1, $visitor->armyLists()->count());
    }

    public function test_adding_to_an_account_needs_a_login_and_a_working_link(): void
    {
        $armyList = ArmyList::factory()->create();
        $armyList->share();
        $token = $armyList->share_token;

        $this->post(route('armies.shared.copy', $token))->assertRedirect(route('login'));

        $armyList->stopSharing();
        $this->actingAs(User::factory()->create())
            ->post(route('armies.shared.copy', $token))
            ->assertNotFound();
    }

    public function test_the_page_knows_the_visitors_own_list(): void
    {
        $armyList = ArmyList::factory()->create();
        $armyList->share();

        $this->get((string) $armyList->shareUrl())
            ->assertInertia(fn ($page) => $page->where('shared.is_own', false));
        $this->actingAs($armyList->user)->get((string) $armyList->shareUrl())
            ->assertInertia(fn ($page) => $page->where('shared.is_own', true));
    }

    public function test_anyone_can_open_the_scanner(): void
    {
        $this->get(route('scan'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('armies/Scan'));
    }
}
