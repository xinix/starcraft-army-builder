<?php

namespace App\Http\Requests;

use App\Enums\EngagementScale;
use App\Models\User;
use App\Support\Army\ArmyValidator;
use App\Support\Army\Roster;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SaveArmyListRequest extends FormRequest
{
    private ?Roster $roster = null;

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:80'],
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

    /**
     * Apply the army building rules once the payload itself is well-formed.
     *
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($this->reachedListLimit()) {
                    $limit = config('armies.max_per_user');
                    $validator->errors()->add('armies', "You can save up to {$limit} armies. Delete one first.");
                }

                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                foreach (app(ArmyValidator::class)->validate($this->roster()) as $field => $messages) {
                    foreach ($messages as $message) {
                        $validator->errors()->add($field, $message);
                    }
                }
            },
        ];
    }

    /**
     * New lists count against the per-user limit (config/armies.php); updating an existing list never does.
     */
    private function reachedListLimit(): bool
    {
        $user = $this->user();

        return $this->route('armyList') === null
            && $user instanceof User
            && $user->armyLists()->count() >= (int) config('armies.max_per_user');
    }

    public function roster(): Roster
    {
        /** @var array{faction: string, scale: string, tactical_cards?: list<string>, units?: list<array{unit: string, composition: int, upgrades?: list<int>}>, missions?: list<string>, deployments?: list<string>} $input */
        $input = $this->safe()->except('name');

        return $this->roster ??= Roster::fromInput($input);
    }
}
