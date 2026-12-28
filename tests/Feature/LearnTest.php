<?php

namespace Tests\Feature;

use Tests\TestCase;

class LearnTest extends TestCase
{
    public function test_new_players_can_open_the_tutorial_without_an_account(): void
    {
        $this->get(route('learn'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Learn'));
    }
}
