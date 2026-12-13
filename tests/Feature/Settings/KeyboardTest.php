<?php

namespace Tests\Feature\Settings;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KeyboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_keyboard_page_is_displayed(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('keyboard.edit'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('settings/Keyboard'));
    }

    public function test_guests_are_sent_to_the_login_page(): void
    {
        $this->get(route('keyboard.edit'))->assertRedirect(route('login'));
    }
}
