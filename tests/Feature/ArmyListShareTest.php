<?php

namespace Tests\Feature;

use App\Models\ArmyList;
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
}
