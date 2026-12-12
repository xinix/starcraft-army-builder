<?php

namespace Database\Factories;

use App\Enums\EngagementScale;
use App\Models\ArmyList;
use App\Models\Faction;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Creates the list header only; cards and units are attached by the test that needs them.
 *
 * @extends Factory<ArmyList>
 */
class ArmyListFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'faction_id' => fn () => Faction::query()->inRandomOrder()->value('id'),
            'name' => fake()->words(3, true),
            'scale' => EngagementScale::Standard,
        ];
    }
}
