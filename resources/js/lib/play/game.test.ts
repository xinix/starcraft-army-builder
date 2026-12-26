import missions from '../../../../database/data/missions.json';
import units from '../../../../database/data/units.json';
import { describe, expect, it } from 'vite-plus/test';
import {
    activateMarker,
    advance,
    cardAbilityStatus,
    currentSupply,
    damage,
    deploy,
    fitsPool,
    heal,
    loseModel,
    markersToActivate,
    markerWorth,
    newGame,
    nextSupplyDrop,
    ownSupplyLost,
    readyCard,
    respawnRaisesSupply,
    returnModel,
    roundPoints,
    SCORING,
    supplyFor,
    supplyOnTable,
    supplyPool,
    takeOff,
    toggleActivated,
    unitAbilityStatus,
    useCardAbility,
    useUnitAbility,
    waitingUnits,
} from '@/lib/play/game';
import type { Game, Side, Table } from '@/lib/play/game';
import { buildRoster } from '@/lib/play/roster';
import { hasScoring } from '@/lib/play/scoring';
import { allUnits, presetArmies, testArmy } from '@/lib/play/testArmy';
import type { EngagementScale, MissionSide } from '@/types/army';
import type { PlayArmy } from '@/types/play';

function start(
    army: PlayArmy,
    mission = 'hold-position',
    scale: EngagementScale = army.scale,
): {
    game: Game;
    table: Table;
    unit: (name: string) => Table['roster']['units'][number];
    card: (slug: string) => Table['roster']['cards'][number];
} {
    const roster = buildRoster(army);
    const side = missions.find((m) => m.slug === mission)!.sides[
        scale
    ] as MissionSide;
    const table = { roster, side };

    return {
        game: newGame(
            {
                scale,
                mission,
                deployment: 'agria-valley',
                colour: 'red',
                first: 'you',
            },
            roster,
        ),
        table,
        unit: (name) => roster.units.find((u) => u.name === name)!,
        card: (slug) => roster.cards.find((c) => c.slug === slug)!,
    };
}

const terran = () =>
    testArmy({
        faction: 'terran-armed',
        cards: ['barracks', 'factory', 'barracks-proxy'],
        units: [
            { unit: 'marine', models: 9 },
            { unit: 'marauder', models: 2, upgrades: ['Kinetic Foam'] },
            { unit: 'marauder', models: 2 },
            { unit: 'medic', models: 3 },
        ],
    });

/** Play on until the start of `round`, or to the end of the game. */
function toRound(game: Game, table: Table, round: number): void {
    while (game.round < round && !game.result) {
        advance(game, table);
    }
}

const own = (game: Game, owners: Record<number, Side>) =>
    Object.entries(owners).forEach(([marker, owner]) => {
        game.markers[Number(marker)].owner = owner;
    });

describe('supply', () => {
    it('knows the supply of every unit at every size on its card', () => {
        const roster = buildRoster(
            testArmy({ faction: 'terran-armed', units: allUnits() }),
        );

        for (const unit of units) {
            const played = roster.units.find((u) => u.slug === unit.slug)!;

            for (const { models, supply } of unit.compositions) {
                expect(supplyFor(played, models), unit.slug).toBe(supply);
            }

            expect(played.hitPoints, unit.slug).toBeGreaterThan(0);
        }
    });

    it('limits deployment to the pool and lifts the limit in the final round', () => {
        const { game, table, unit } = start(terran());

        expect(supplyPool(game, table)).toBe(3);
        deploy(game, unit('Marine'));
        deploy(game, unit('Marauder A'));
        expect(supplyOnTable(game, table)).toBe(3);
        expect(fitsPool(game, table, unit('Medic'))).toBe(false);

        toRound(game, table, 2);
        expect(supplyPool(game, table)).toBe(4);
        expect(fitsPool(game, table, unit('Medic'))).toBe(true);

        toRound(game, table, 5);
        expect(supplyPool(game, table)).toBeNull();
    });

    it('leaves Medics with Advanced Medic Facilities out of the pool', () => {
        const { game, table, unit } = start(
            testArmy({
                faction: 'terran-armed',
                units: [
                    {
                        unit: 'medic',
                        models: 3,
                        upgrades: ['Advanced Medic Facilities'],
                    },
                ],
            }),
        );
        deploy(game, unit('Medic'));

        expect(supplyOnTable(game, table)).toBe(0);
        loseModel(game, unit('Medic'));
        loseModel(game, unit('Medic'));
        expect(ownSupplyLost(game, table)).toBe(1);
    });
});

describe('damage', () => {
    it('removes models, carries damage over and scores lost supply for the opponent', () => {
        const { game, table, unit } = start(terran());
        const marine = unit('Marine');
        const state = game.units[marine.id];
        deploy(game, marine);

        expect(nextSupplyDrop(marine, state)).toEqual({ models: 6, supply: 1 });
        damage(game, marine, 5);
        expect(state).toMatchObject({ models: 7, damage: 1, supplyLost: 0 });

        damage(game, marine, 1);
        expect(state).toMatchObject({ models: 6, damage: 0, supplyLost: 1 });
        expect(currentSupply(marine, state)).toBe(1);
        expect(roundPoints(game, table)).toEqual({ you: 0, opponent: 1 });
    });

    it('heals damage but not models, and takes a mistake back in full', () => {
        const { game, unit } = start(terran());
        const marine = unit('Marine');
        const state = game.units[marine.id];
        deploy(game, marine);
        damage(game, marine, 7);
        heal(game, marine, 5);
        expect(state).toMatchObject({ models: 6, damage: 0, supplyLost: 1 });

        expect(respawnRaisesSupply(marine, state)).toBe(true);
        returnModel(game, marine);
        expect(state).toMatchObject({ models: 7, supplyLost: 0 });
        expect(respawnRaisesSupply(marine, state)).toBe(false);
    });

    it('destroys a unit with its last model', () => {
        const { game, unit } = start(terran());
        const marauder = unit('Marauder A');
        deploy(game, marauder);

        // Kinetic Foam: 6 hit points instead of 5.
        expect(marauder.card.stats.hit_points).toBe('6');
        damage(game, marauder, 11);
        expect(game.units[marauder.id].models).toBe(1);
        damage(game, marauder, 40);
        expect(game.units[marauder.id]).toMatchObject({
            at: 'destroyed',
            models: 0,
            damage: 0,
            supplyLost: 1,
        });
    });

    it('gives the first model its shield and drops the Shielded status', () => {
        const { game, unit } = start(
            testArmy({
                faction: 'khalai',
                units: [{ unit: 'zealot', models: 3 }],
            }),
        );
        const zealot = unit('Zealot');
        const state = game.units[zealot.id];
        deploy(game, zealot);

        // Hit points 4, shield 3.
        damage(game, zealot, 3);
        expect(state).toMatchObject({ models: 3, shielded: true });
        damage(game, zealot, 1);
        expect(state).toMatchObject({ models: 3, shielded: false });
        heal(game, zealot, 4);
        expect(state.shielded).toBe(false);
        damage(game, zealot, 7);
        expect(state).toMatchObject({ models: 2, damage: 0 });
        damage(game, zealot, 4);
        expect(state.models).toBe(1);
    });

    it('puts Stimpack damage on the marker without removing a model', () => {
        const { game, unit } = start(terran());
        const marine = unit('Marine');
        const state = game.units[marine.id];
        const stimpack = marine.card.phases.find((p) => p.phase === 'Movement')!
            .abilities[0];
        deploy(game, marine);
        useUnitAbility(game, marine, { phase: 'Movement', ...stimpack }, [
            'card-0',
        ]);

        expect(state).toMatchObject({ models: 9, damage: 2 });
        damage(game, marine, 1);
        expect(state).toMatchObject({ models: 8, damage: 1 });
    });
});

describe('abilities', () => {
    it('lets a card pay for a unit or do its own ability, not both, until the round ends', () => {
        const { game, table, unit, card } = start(terran());
        const marine = unit('Marine');
        const stimpack = {
            phase: 'Movement',
            ...marine.card.phases[0].abilities[0],
        };
        const barracks = card('barracks');

        expect(unitAbilityStatus(game, table, marine, stimpack)).toEqual({
            can: false,
            reason: 'reserve',
        });
        deploy(game, marine);
        expect(unitAbilityStatus(game, table, marine, stimpack).can).toBe(true);
        useUnitAbility(game, marine, stimpack, [barracks.id]);

        expect(unitAbilityStatus(game, table, marine, stimpack)).toEqual({
            can: false,
            reason: 'used',
        });
        expect(
            cardAbilityStatus(game, barracks, barracks.abilities[0]),
        ).toEqual({ can: false, reason: 'exhausted' });
        readyCard(game, barracks);
        expect(
            cardAbilityStatus(game, barracks, barracks.abilities[0]).can,
        ).toBe(true);
        advance(game, table);
        expect(
            cardAbilityStatus(game, barracks, barracks.abilities[0]),
        ).toEqual({ can: false, reason: 'phase' });

        useCardAbility(game, card('factory'), card('factory').abilities[0]);
        toRound(game, table, 2);
        expect(game.exhausted).toEqual([]);
        expect(unitAbilityStatus(game, table, marine, stimpack).can).toBe(true);
    });

    it('reads what every card gives from its printed cost', () => {
        const { card } = start(
            testArmy({
                faction: 'kerrigans-swarm',
                cards: ['six-pool', 'cocoon', 'accel-creep'],
                units: [],
            }),
        );

        expect(card('six-pool').resource).toBe(2);
        expect(card('cocoon')).toMatchObject({
            resource: 0,
            exhaustible: true,
        });
        expect(card('accel-creep').exhaustible).toBe(false);
    });

    it('keeps once per game abilities used and claims the first player marker', () => {
        const { game, table, card } = start(terran());
        const faction = card('terran-armed');
        const tenacity = faction.abilities.find((a) =>
            a.text.includes('First Player Marker'),
        )!;
        game.first = 'opponent';
        useCardAbility(game, faction, tenacity);
        expect(game.first).toBe('you');

        toRound(game, table, 2);
        expect(cardAbilityStatus(game, faction, tenacity)).toEqual({
            can: false,
            reason: 'used-once',
        });
    });

    it('does not exhaust the Academy for its discount', () => {
        const { game, card } = start(
            testArmy({
                faction: 'terran-armed',
                cards: ['academy'],
                units: [],
            }),
        );
        const academy = card('academy');
        useCardAbility(game, academy, academy.abilities[0]);

        expect(game.exhausted).toEqual([]);
        expect(cardAbilityStatus(game, academy, academy.abilities[0])).toEqual({
            can: false,
            reason: 'used',
        });
    });
});

describe('phases', () => {
    it('asks for units on the table, and in Combat only for engaged ones', () => {
        const { game, table, unit } = start(terran());
        deploy(game, unit('Marine'));
        expect(waitingUnits(game, table)).toEqual([]);

        advance(game, table);
        expect(waitingUnits(game, table)).toHaveLength(1);
        toggleActivated(game, unit('Marine'), game.phase);
        expect(waitingUnits(game, table)).toEqual([]);

        advance(game, table);
        expect(waitingUnits(game, table)).toEqual([]);
        game.units[unit('Marine').id].engaged = true;
        expect(waitingUnits(game, table)).toHaveLength(1);
    });

    it('gives the first turn to the player with fewer points', () => {
        const { game, table } = start(terran());
        toRound(game, table, 2);
        expect(game.first).toBe('roll-off');
        game.counts.enemySupply = 2;
        toRound(game, table, 3);
        expect(game.first).toBe('opponent');
    });

    it('takes tokens with a timed life off the table and keeps structures', () => {
        const { game, table, unit } = start(
            testArmy({
                faction: 'khalai',
                units: [{ unit: 'reaver', models: 1 }],
            }),
        );
        deploy(game, unit('Scarab'));
        deploy(game, unit('Pylon'));
        deploy(game, unit('Reaver'));
        advance(game, table);
        expect(waitingUnits(game, table).map((u) => u.name)).toEqual([
            'Reaver',
            'Scarab',
        ]);

        toRound(game, table, 2);
        expect(game.units[unit('Scarab').id].at).toBe('reserve');
        expect(game.units[unit('Pylon').id].at).toBe('table');
    });
});

describe('end of the game', () => {
    it('counts units left in Reserves as destroyed when the last round is scored', () => {
        const { game, table, unit } = start(terran());
        deploy(game, unit('Marine'));
        toRound(game, table, 5);
        expect(ownSupplyLost(game, table)).toBe(0);

        while (game.phase < SCORING) {
            advance(game, table);
        }

        // Two Marauders and the Medics, 1 supply each.
        expect(ownSupplyLost(game, table)).toBe(3);
        advance(game, table);
        expect(game.points).toEqual({ you: 0, opponent: 3 });
        expect(game.result?.winner).toBe('opponent');
    });

    it('does not score a unit that went back to Reserves', () => {
        const { game, table, unit } = start(terran());
        deploy(game, unit('Marine'));
        takeOff(game, unit('Marine'));
        expect(ownSupplyLost(game, table)).toBe(0);
    });

    it('ends at once on the lead printed on the mission', () => {
        const { game, table } = start(terran());
        game.counts.enemySupply = 7;
        toRound(game, table, 2);
        expect(game.result).toBeNull();
        game.counts.enemySupply = 1;
        toRound(game, table, 3);
        expect(game.result).toMatchObject({ winner: 'you' });
        expect(game.round).toBe(2);
    });

    it('has no early win on Artefact Hunt', () => {
        const { game, table } = start(terran(), 'artefact');
        game.counts.enemySupply = 30;
        toRound(game, table, 2);
        expect(game.result).toBeNull();
    });

    it('gives the survivor 10 VP when an army is wiped out', () => {
        const { game, table } = start(terran());

        for (const unit of table.roster.units) {
            deploy(game, unit);
            damage(game, unit, 999);
        }

        // Supply 2 + 1 + 1 + 1, plus 10.
        expect(roundPoints(game, table).opponent).toBe(15);
        toRound(game, table, 2);
        expect(game.result?.winner).toBe('opponent');
    });
});

describe('missions', () => {
    it('has scoring for every mission in the catalog', () => {
        missions.forEach(({ slug }) =>
            expect(hasScoring(slug), slug).toBe(true),
        );
    });

    // You are red: markers 1 and 3 are yours, 2 and 4 theirs, 5 neutral.
    it.each<[string, EngagementScale, number, number[]]>([
        ['gather', 'standard', 1, [0, 0, 0, 0, 0]],
        ['gather', 'standard', 2, [0, 2, 0, 2, 0]],
        ['hold-position', 'standard', 2, [1, 2, 1, 2, 1]],
        ['frontlines', 'standard', 2, [1, 1, 1, 1, 1]],
        ['divide', 'standard', 1, [0, 0, 0, 0, 2]],
        ['fire-sky', 'standard', 2, [0, 1, 0, 1, 1]],
        ['media-blitz', 'standard', 1, [0, 0, 0, 0, 0]],
        ['media-blitz', 'standard', 3, [1, 2, 1, 2, 3]],
        ['media-blitz', 'standard', 4, [0, 1, 0, 1, 2]],
    ])('%s %s scores markers in round %i', (mission, scale, round, worth) => {
        const { game, table } = start(terran(), mission, scale);
        toRound(game, table, round);

        expect(
            [1, 2, 3, 4, 5].map((marker) => markerWorth(game, marker, 'you')),
        ).toEqual(worth);
    });

    it('Frontlines pays extra for a marker taken from the opponent', () => {
        const { game, table } = start(terran(), 'frontlines');
        own(game, { 5: 'opponent' });
        toRound(game, table, 2);
        own(game, { 5: 'you' });
        expect(roundPoints(game, table)).toEqual({ you: 3, opponent: 0 });
        toRound(game, table, 3);
        expect(roundPoints(game, table)).toEqual({ you: 1, opponent: 0 });
    });

    it('Supply Drop switches markers on, scores the round number and removes them', () => {
        const { game, table } = start(terran(), 'supply-drop');
        expect(markersToActivate(game)).toEqual([]);
        toRound(game, table, 2);
        expect(markersToActivate(game)).toEqual([1, 2, 5]);
        activateMarker(game, 5);
        expect(markersToActivate(game)).toEqual([]);
        own(game, { 5: 'you' });
        toRound(game, table, 3);
        expect(game.points.you).toBe(2);
        expect(game.markers[5]).toMatchObject({ removed: true, owner: null });
        expect(markersToActivate(game)).toEqual([1, 2]);
    });

    it('Supply Drop on a Standard table starts in round 1 and ends with marker 5', () => {
        const { game, table } = start(terran(), 'supply-drop', 'standard');
        expect(markersToActivate(game)).toEqual([1, 2, 3, 4]);
        toRound(game, table, 5);
        expect(markersToActivate(game)).toEqual([]);
        expect(game.markers[5].activated).toBe(5);
        own(game, { 5: 'you' });
        expect(roundPoints(game, table).you).toBe(5);
    });

    it.each<[EngagementScale, number, number]>([
        ['skirmish', 3 + 1, 0],
        ['standard', 4 + 2 + 2, 2],
    ])(
        'Artefact Hunt on %s scores claims at the end',
        (scale, you, opponent) => {
            const { game, table } = start(terran(), 'artefact', scale);
            table.roster.units.forEach((unit) => deploy(game, unit));
            own(game, { 2: 'you' });
            game.counts.you = 1;
            expect(roundPoints(game, table)).toEqual({ you: 0, opponent: 0 });
            toRound(game, table, 5);
            game.counts.you = 1;
            expect(roundPoints(game, table)).toEqual({ you, opponent });
        },
    );

    it('counts Gather actions and quarters', () => {
        for (const mission of ['gather', 'divide']) {
            const { game, table } = start(terran(), mission);
            game.counts.you = 2;
            game.counts.opponent = 1;
            expect(roundPoints(game, table)).toEqual({ you: 2, opponent: 1 });
        }
    });
});

it('plays every preset army through every mission without losing count', () => {
    for (const army of presetArmies()) {
        for (const { slug } of missions) {
            const { game, table } = start(army, slug);
            let steps = 0;

            while (!game.result && steps++ < 40) {
                for (const unit of table.roster.units) {
                    if (
                        game.units[unit.id].at === 'reserve' &&
                        fitsPool(game, table, unit)
                    ) {
                        deploy(game, unit);
                    }

                    damage(game, unit, 1);
                    expect(Number.isFinite(game.units[unit.id].damage)).toBe(
                        true,
                    );
                }

                advance(game, table);
            }

            expect(game.result, `${army.faction.slug} ${slug}`).not.toBeNull();
            const sum = (side: Side) =>
                game.history.reduce((total, round) => total + round[side], 0);
            expect(game.points).toEqual({
                you: sum('you'),
                opponent: sum('opponent'),
            });
            // The stored game is plain data.
            expect(JSON.parse(JSON.stringify(game))).toEqual(game);
        }
    }
});
