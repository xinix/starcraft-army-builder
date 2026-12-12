<?php

namespace App\Models;

use App\Enums\EngagementScale;
use Database\Factories\ArmyListFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property int $user_id
 * @property int $faction_id
 * @property string $name
 * @property EngagementScale $scale
 * @property string|null $share_token Set while the list has a public link.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 * @property-read Faction $faction
 * @property-read Collection<int, TacticalCard> $tacticalCards
 * @property-read Collection<int, ArmyListUnit> $units
 * @property-read Collection<int, Mission> $missions
 * @property-read Collection<int, Deployment> $deployments
 */
#[Fillable(['name', 'faction_id', 'scale'])]
class ArmyList extends Model
{
    /** @use HasFactory<ArmyListFactory> */
    use HasFactory;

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

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Faction, $this>
     */
    public function faction(): BelongsTo
    {
        return $this->belongsTo(Faction::class);
    }

    /**
     * One pivot row per copy, so non-unique cards can appear more than once.
     *
     * @return BelongsToMany<TacticalCard, $this>
     */
    public function tacticalCards(): BelongsToMany
    {
        return $this->belongsToMany(TacticalCard::class)->withPivot('id')->orderByPivot('id');
    }

    /**
     * @return HasMany<ArmyListUnit, $this>
     */
    public function units(): HasMany
    {
        return $this->hasMany(ArmyListUnit::class)->orderBy('position');
    }

    /**
     * @return BelongsToMany<Mission, $this>
     */
    public function missions(): BelongsToMany
    {
        return $this->belongsToMany(Mission::class);
    }

    /**
     * @return BelongsToMany<Deployment, $this>
     */
    public function deployments(): BelongsToMany
    {
        return $this->belongsToMany(Deployment::class);
    }

    /**
     * Create the public link if the list has none yet. The token is unguessable; anyone with the URL can view the list.
     */
    public function share(): void
    {
        if ($this->share_token === null) {
            $this->forceFill(['share_token' => Str::random(24)])->save();
        }
    }

    public function stopSharing(): void
    {
        $this->forceFill(['share_token' => null])->save();
    }

    public function shareUrl(): ?string
    {
        return $this->share_token === null ? null : route('armies.shared', $this->share_token);
    }

    public function gasUsed(): int
    {
        return (int) $this->tacticalCards->sum('gas_cost');
    }

    public function mineralsUsed(): int
    {
        return (int) $this->units->sum(fn (ArmyListUnit $unit): int => $unit->mineralCost());
    }
}
