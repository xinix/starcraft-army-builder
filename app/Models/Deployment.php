<?php

namespace App\Models;

use App\Enums\EngagementScale;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * One side of a deployment card. Each physical card has a Standard and a Skirmish layout with different names.
 *
 * @property int $id
 * @property string $slug
 * @property string $name
 * @property string $abbreviation
 * @property EngagementScale $scale
 * @property int $markers
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['slug', 'name', 'abbreviation', 'scale', 'markers'])]
class Deployment extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'scale' => EngagementScale::class,
        ];
    }
}
