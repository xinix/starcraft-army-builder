<?php

namespace App\Support\Army;

use App\Enums\EngagementScale;
use App\Http\Resources\DeploymentResource;
use App\Http\Resources\FactionResource;
use App\Http\Resources\MissionResource;
use App\Http\Resources\TacticalCardResource;
use App\Http\Resources\UnitResource;
use App\Models\Deployment;
use App\Models\Faction;
use App\Models\Mission;
use App\Models\TacticalCard;
use App\Models\Unit;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;

/**
 * Every card the builder needs, as one cached payload. The cache is cleared by CardCatalogSeeder.
 */
class CardCatalog
{
    public const CACHE_KEY = 'card-catalog';

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return Cache::rememberForever(self::CACHE_KEY, fn (): array => $this->plain($this->build()));
    }

    /**
     * @return array<string, mixed>
     */
    private function build(): array
    {
        return [
            'scales' => collect(EngagementScale::cases())->mapWithKeys(fn (EngagementScale $scale) => [$scale->value => [
                'name' => $scale->label(),
                'minerals' => $scale->mineralLimit(),
                'gas' => $scale->gasLimit(),
                'battlefield' => $scale->battlefield(),
            ]])->all(),
            'factions' => FactionResource::collection(Faction::query()->orderBy('id')->get())->resolve(),
            'tactical_cards' => TacticalCardResource::collection(TacticalCard::query()->orderBy('id')->get())->resolve(),
            'units' => UnitResource::collection(Unit::query()->with(['compositions', 'upgrades'])->orderBy('id')->get())->resolve(),
            'missions' => MissionResource::collection(Mission::query()->orderBy('id')->get())->resolve(),
            'deployments' => DeploymentResource::collection(Deployment::query()->orderBy('id')->get())->resolve(),
            // Ready-made armies (the rulebook's example armies); the builder resolves them to ids.
            'presets' => File::json(database_path('data/preset_armies.json')),
        ];
    }

    /**
     * Reduce the payload to scalars and arrays. Laravel 13 only unserializes allowed classes from the
     * cache, so a cached Collection or enum would come back as __PHP_Incomplete_Class.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function plain(array $payload): array
    {
        /** @var array<string, mixed> */
        return json_decode(json_encode($payload, JSON_THROW_ON_ERROR), true, flags: JSON_THROW_ON_ERROR);
    }

    public static function forget(): void
    {
        Cache::forget(self::CACHE_KEY);
    }
}
