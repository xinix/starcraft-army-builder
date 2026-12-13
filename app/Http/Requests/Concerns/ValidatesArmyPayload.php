<?php

namespace App\Http\Requests\Concerns;

use App\Enums\EngagementScale;
use App\Support\Army\Roster;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

/**
 * The shape of the builder payload: card slugs, composition ids and upgrade ids.
 * Shared by saving a list and printing an unsaved one.
 */
trait ValidatesArmyPayload
{
    private ?Roster $roster = null;

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    protected function armyPayloadRules(): array
    {
        return [
            'faction' => ['required', 'string', Rule::exists('factions', 'slug')],
            'scale' => ['required', Rule::enum(EngagementScale::class)],
            'tactical_cards' => ['present', 'array', 'max:30'],
            'tactical_cards.*' => ['string', Rule::exists('tactical_cards', 'slug')],
            'units' => ['present', 'array', 'max:40'],
            'units.*.unit' => ['required', 'string', Rule::exists('units', 'slug')],
            'units.*.composition' => ['required', 'integer'],
            // Each upgrade once per unit; two units of the same type may buy the same upgrades.
            // (A 'distinct' rule on units.*.upgrades.* would compare across all units.)
            'units.*.upgrades' => ['present', 'array', $this->noRepeatedUpgrades(...)],
            'units.*.upgrades.*' => ['integer'],
            'missions' => ['present', 'array'],
            'missions.*' => ['string', 'distinct', Rule::exists('missions', 'slug')],
            'deployments' => ['present', 'array'],
            'deployments.*' => ['string', 'distinct', Rule::exists('deployments', 'slug')],
        ];
    }

    /**
     * @param  Closure(string): mixed  $fail
     */
    private function noRepeatedUpgrades(string $attribute, mixed $value, Closure $fail): void
    {
        if (is_array($value) && count($value) !== count(array_unique($value))) {
            $fail('A unit can buy each upgrade only once.');
        }
    }

    public function roster(): Roster
    {
        /** @var array{faction: string, scale: string, tactical_cards?: list<string>, units?: list<array{unit: string, composition: int, upgrades?: list<int>}>, missions?: list<string>, deployments?: list<string>} $input */
        $input = $this->safe()->except('name');

        return $this->roster ??= Roster::fromInput($input);
    }
}
