<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\ValidatesArmyPayload;
use App\Models\User;
use App\Support\Army\ArmyValidator;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SaveArmyListRequest extends FormRequest
{
    use ValidatesArmyPayload;

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:80'],
            ...$this->armyPayloadRules(),
        ];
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
}
