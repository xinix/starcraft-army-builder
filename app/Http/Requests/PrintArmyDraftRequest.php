<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\ValidatesArmyPayload;
use App\Support\Army\RosterUnit;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * An unsaved army from the builder, sent as one base64url-encoded JSON query parameter ("army")
 * so the print page survives a reload. Play mode opens an unsaved army the same way. Armies that
 * break the army building rules still print; the sheet marks them as not valid, like a saved list.
 */
class PrintArmyDraftRequest extends FormRequest
{
    use ValidatesArmyPayload;

    /** The shared list this army was copied from, or 0. */
    public int $listId = 0;

    protected function prepareForValidation(): void
    {
        // Read it first: replacing the input below also replaces the query of a GET request.
        $this->listId = max(0, (int) $this->string('list')->toString());
        $encoded = $this->query('army');
        $json = is_string($encoded) ? base64_decode(strtr($encoded, '-_', '+/'), true) : false;
        $payload = $json === false ? null : json_decode($json, true);

        $this->replace(is_array($payload) ? $payload : []);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['nullable', 'string', 'max:80'],
            ...$this->armyPayloadRules(),
        ];
    }

    /**
     * The sheet needs every unit's composition and upgrades to be on that unit's card.
     *
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $this->roster()->units->each(function (RosterUnit $entry, int $index) use ($validator): void {
                    if ($entry->composition === null || $entry->invalidUpgradeIds !== []) {
                        $validator->errors()->add("units.{$index}", "{$entry->unit->name} has a size or upgrade that is not on its card.");
                    }
                });
            },
        ];
    }

    public function armyName(): string
    {
        $name = $this->validated('name');

        return is_string($name) && $name !== '' ? $name : 'Unsaved army';
    }
}
