<?php

namespace App\Support;

use App\Enums\ArmySlot;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Community numbers for the homepage: how many players and armies there are, and what
 * they field. Only counts, never anything about one player. Cached for a few minutes,
 * so a busy homepage doesn't run the queries on every visit.
 */
class SiteStats
{
    public const CACHE_KEY = 'site-stats';

    /**
     * @return array{commanders: int, armies: int, shared: int, races: array<string, int>, scales: array<string, int>, factions: list<array{name: string, race: string, abbreviation: string, armies: int}>, heroes: list<array{name: string, race: string, armies: int}>, units: list<array{name: string, race: string, armies: int}>}
     */
    public function get(): array
    {
        return Cache::remember(self::CACHE_KEY, now()->addMinutes(10), fn (): array => $this->build());
    }

    /**
     * @return array{commanders: int, armies: int, shared: int, races: array<string, int>, scales: array<string, int>, factions: list<array{name: string, race: string, abbreviation: string, armies: int}>, heroes: list<array{name: string, race: string, armies: int}>, units: list<array{name: string, race: string, armies: int}>}
     */
    private function build(): array
    {
        $factions = array_values(DB::table('army_lists')
            ->join('factions', 'factions.id', '=', 'army_lists.faction_id')
            ->select('factions.name', 'factions.race', 'factions.abbreviation', DB::raw('count(*) as armies'))
            ->groupBy('factions.id', 'factions.name', 'factions.race', 'factions.abbreviation')
            ->orderByDesc('armies')
            ->orderBy('factions.name')
            ->get()
            ->map(fn (object $row): array => [
                'name' => (string) $row->name,
                'race' => (string) $row->race,
                'abbreviation' => (string) $row->abbreviation,
                'armies' => (int) $row->armies,
            ])
            ->all());

        $races = ['terran' => 0, 'zerg' => 0, 'protoss' => 0];

        foreach ($factions as $faction) {
            $races[$faction['race']] = ($races[$faction['race']] ?? 0) + $faction['armies'];
        }

        /** @var array<string, int> $scales */
        $scales = DB::table('army_lists')
            ->select('scale', DB::raw('count(*) as armies'))
            ->groupBy('scale')
            ->pluck('armies', 'scale')
            ->map(fn (mixed $count): int => (int) $count)
            ->all();

        return [
            'commanders' => DB::table('users')->count(),
            'armies' => DB::table('army_lists')->count(),
            'shared' => DB::table('army_lists')->whereNotNull('share_token')->count(),
            'races' => $races,
            'scales' => ['skirmish' => $scales['skirmish'] ?? 0, 'standard' => $scales['standard'] ?? 0],
            'factions' => $factions,
            'heroes' => $this->popularUnits(heroes: true),
            'units' => $this->popularUnits(heroes: false),
        ];
    }

    /**
     * Units fielded in the most armies; an army with two of the same unit counts once.
     *
     * @return list<array{name: string, race: string, armies: int}>
     */
    private function popularUnits(bool $heroes, int $limit = 3): array
    {
        return array_values(DB::table('army_list_units')
            ->join('units', 'units.id', '=', 'army_list_units.unit_id')
            ->where('units.army_slot', $heroes ? '=' : '!=', ArmySlot::Hero->value)
            ->select('units.name', 'units.race', DB::raw('count(distinct army_list_units.army_list_id) as armies'))
            ->groupBy('units.id', 'units.name', 'units.race')
            ->orderByDesc('armies')
            ->orderBy('units.name')
            ->limit($limit)
            ->get()
            ->map(fn (object $row): array => [
                'name' => (string) $row->name,
                'race' => (string) $row->race,
                'armies' => (int) $row->armies,
            ])
            ->all());
    }
}
