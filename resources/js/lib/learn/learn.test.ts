import { describe, expect, it } from 'vite-plus/test';
import missions from '../../../../database/data/missions.json';
import tacticalCards from '../../../../database/data/tactical_cards.json';
import unitProfiles from '../../../../database/data/unit_profiles.json';
import { applyDamage, ATTACKS, d3, playAttack } from '@/lib/learn/dice';
import type { AttackKey } from '@/lib/learn/dice';
import { DUO, MODES, nameSides } from '@/lib/learn/duo';
import {
    distance,
    gap,
    SPOTS,
    TABLE,
    TABLES,
    TERRAIN,
    UNIT_KEYS,
    UNITS,
    ZONE,
} from '@/lib/learn/scene';
import type { Formation, Point, UnitKey } from '@/lib/learn/scene';
import { CHAPTERS, GEAR, STEPS, SUPPLY_POOL } from '@/lib/learn/steps';

type Weapon = {
    name: string;
    range: string;
    roa: string;
    hit: string;
    surge: string;
    surge_dice: string;
    damage: string;
    keywords: string | null;
};
type Profile = {
    stats: Record<string, string>;
    combat_tags: string[];
    base: string;
    supply_brackets: [number, number][];
    phases: {
        phase: string;
        weapons: Weapon[];
        abilities: { name: string; cost: string | null; text: string }[];
    }[];
    upgrades: Record<string, { abilities: { name: string; text: string }[] }>;
};

const profile = (key: UnitKey): Profile =>
    (unitProfiles.units as unknown as Record<string, Profile>)[UNITS[key].slug];
const speed = (key: UnitKey): number => parseInt(profile(key).stats.speed, 10);
const weapon = (key: UnitKey, phase: string): Weapon =>
    profile(key).phases.find((p) => p.phase === phase)!.weapons[0];
const ability = (key: UnitKey, name: string) =>
    profile(key)
        .phases.flatMap((p) => p.abilities)
        .find((a) => a.name === name)!;
const supply = (key: UnitKey, models: number): number =>
    profile(key).supply_brackets.find(([upTo]) => models <= upTo)![1];

/** Positions are rounded to a hundredth of an inch. */
const ROUNDING = 0.02;

const segmentsCross = (a: Point, b: Point, c: Point, d: Point): boolean => {
    const side = (p: Point, q: Point, r: Point) =>
        (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);

    return (
        side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
    );
};
const blocked = (a: Point, b: Point): boolean =>
    TERRAIN.some(({ x, y, w, h }) => {
        const corners: Point[] = [
            [x, y],
            [x + w, y],
            [x + w, y + h],
            [x, y + h],
        ];

        return corners.some((corner, i) =>
            segmentsCross(a, b, corner, corners[(i + 1) % 4]),
        );
    });

const pairs = (table: Formation): [UnitKey, Point][] =>
    UNIT_KEYS.flatMap((key) =>
        (table[key] ?? []).map((at): [UnitKey, Point] => [key, at]),
    );

describe('the example table', () => {
    it('uses the printed base sizes and starting supply', () => {
        for (const key of UNIT_KEYS) {
            const size = Number(profile(key).base.match(/\d+/)![0]);

            expect(UNITS[key].base * 2 * 25.4, key).toBeCloseTo(size);
            expect(supply(key, UNITS[key].models), key).toBe(1);
        }
    });

    it.each(Object.entries(TABLES))(
        '%s has no overlapping bases and stays on the table and off terrain',
        (_, table) => {
            const models = pairs(table);

            models.forEach(([key, at], i) => {
                const r = UNITS[key].base;

                for (const value of at) {
                    expect(value - r).toBeGreaterThanOrEqual(0);
                    expect(value + r).toBeLessThanOrEqual(TABLE);
                }

                for (const { x, y, w, h } of TERRAIN) {
                    const nearest: Point = [
                        Math.max(x, Math.min(at[0], x + w)),
                        Math.max(y, Math.min(at[1], y + h)),
                    ];
                    expect(distance(at, nearest), key).toBeGreaterThan(r);
                }

                for (const [other, there] of models.slice(i + 1)) {
                    expect(
                        gap(at, key, there, other),
                        `${key} and ${other}`,
                    ).toBeGreaterThanOrEqual(-ROUNDING);
                }
            });
        },
    );

    it('keeps every unit in coherency with its Leading Model', () => {
        const moves: [UnitKey, Point[], number?][] = [
            ['marines', SPOTS.marinesDeployed],
            ['marauders', SPOTS.maraudersDeployed],
            ['marauders', SPOTS.maraudersForward],
            ['marauders', SPOTS.maraudersClosed],
            ['medics', SPOTS.medicsDeployed],
            ['medics', SPOTS.medicsRun],
            ['roaches', SPOTS.roachesAmbush],
            ['roaches', SPOTS.roachesCharged],
            ['zerglings', SPOTS.zerglingsDeployed],
            ['zerglings', SPOTS.zerglingsRun],
            ['marines', SPOTS.marinesOnMarker],
            ['medics', SPOTS.medicsOnMarker],
        ];

        for (const [key, [leader, ...rest]] of moves) {
            for (const model of rest) {
                // Wholly within 3" of the leader's base is 3" from centre to centre.
                expect(distance(leader, model), key).toBeLessThanOrEqual(3);
            }
        }
    });

    it('deploys and runs within Speed', () => {
        const reach = (key: UnitKey, [, y]: Point): number =>
            (UNITS[key].side === 'you' ? y : TABLE - y) + UNITS[key].base;

        const deployed: [UnitKey, Point][] = [
            ['marines', SPOTS.marinesDeployed[0]],
            ['marauders', SPOTS.maraudersDeployed[0]],
            ['medics', SPOTS.medicsDeployed[0]],
            ['zerglings', SPOTS.zerglingsDeployed[0]],
            ['queen', SPOTS.queenDeployed[0]],
        ];

        for (const [key, leader] of deployed) {
            expect(reach(key, leader), key).toBeLessThanOrEqual(speed(key));
        }

        const runs: [UnitKey, Point, Point][] = [
            ['medics', SPOTS.medicsDeployed[0], SPOTS.medicsRun[0]],
            ['zerglings', SPOTS.zerglingsDeployed[0], SPOTS.zerglingsRun[0]],
            ['queen', SPOTS.queenDeployed[0], SPOTS.queenRun[0]],
        ];

        for (const [key, from, to] of runs) {
            expect(distance(from, to), key).toBeLessThanOrEqual(speed(key));
            expect(blocked(from, to), key).toBe(false);
        }
    });

    it('ambushes, moves and closes ranks as the abilities allow', () => {
        const ambush = (unitProfiles.units.roach as unknown as Profile)
            .upgrades['Burrow Ambush'].abilities[0].text;
        expect(ambush).toContain('PLACE (18)');
        expect(ambush).toContain('Within 10"');

        for (const roach of SPOTS.roachesAmbush) {
            expect(TABLE - roach[1] + UNITS.roaches.base).toBeLessThanOrEqual(
                18,
            );
            expect(roach[1]).toBeGreaterThan(ZONE);

            for (const marine of SPOTS.marinesDeployed) {
                expect(
                    gap(roach, 'roaches', marine, 'marines'),
                ).toBeGreaterThan(10);
            }
        }

        const barracks = tacticalCards.find((c) => c.slug === 'barracks')!;
        expect(barracks.abilities[0]).toMatchObject({
            name: 'Go! Go! Go!',
            cost: '1 CP',
        });
        expect(barracks.abilities[0].text).toContain('2" Move');
        expect(
            distance(SPOTS.maraudersDeployed[1], SPOTS.maraudersForward[1]),
        ).toBeLessThanOrEqual(2);

        const [, from] = SPOTS.maraudersForward;
        const [, to] = SPOTS.maraudersClosed;
        const [, roach] = SPOTS.roachesTwoLeft;
        expect(distance(from, to)).toBeLessThanOrEqual(3);
        expect(distance(to, roach)).toBeLessThan(distance(from, roach));
        expect(gap(from, 'marauders', roach, 'roaches')).toBeLessThanOrEqual(1);
        expect(gap(to, 'marauders', roach, 'roaches')).toBeCloseTo(0, 1);
    });

    it('hides the Zerglings from the Marines', () => {
        for (const marine of SPOTS.marinesDeployed) {
            for (const zergling of SPOTS.zerglingsDeployed) {
                expect(blocked(marine, zergling)).toBe(true);
            }
        }
    });

    it('leaves exactly three Marines with a Roach in range and in sight', () => {
        const range = Number(weapon('marines', 'Assault').range);
        const inRange = SPOTS.marinesDeployed.map((marine) =>
            SPOTS.roachesAmbush.some(
                (roach) =>
                    gap(marine, 'marines', roach, 'roaches') <= range &&
                    !blocked(marine, roach),
            ),
        );

        expect(inRange).toEqual([false, true, true, true, false, false]);
    });

    it('needs a 3+ to charge, or a 5+ after Concussive Shells, and arrives on a 6', () => {
        const [start] = SPOTS.roachesAmbush;
        const needed = Math.min(
            ...SPOTS.maraudersForward.map(
                (marauder) => gap(start, 'roaches', marauder, 'marauders') - 1,
            ),
        );
        const slowed = ability('marauders', 'Concusive Shells');

        expect(slowed.cost).toBe('1 CP');
        expect(slowed.text).toContain('DEBUFF Speed (2)');
        expect(Math.ceil(needed)).toBe(7);
        expect(Math.ceil(needed - speed('roaches'))).toBe(3);
        expect(Math.ceil(needed - speed('roaches') + 2)).toBe(5);
        expect(distance(start, SPOTS.roachesCharged[0])).toBeLessThanOrEqual(
            speed('roaches') - 2 + 6,
        );

        for (const roach of SPOTS.roachesCharged) {
            expect(
                Math.min(
                    ...SPOTS.maraudersForward.map((marauder) =>
                        gap(roach, 'roaches', marauder, 'marauders'),
                    ),
                ),
            ).toBeCloseTo(0, 1);
        }
    });

    it('puts everyone in the marker example within 3 inches', () => {
        const marker: Point = [18, 18];

        for (const key of ['marines', 'medics', 'queen'] as const) {
            const nearest = Math.min(
                ...TABLES.markerExample[key].map(
                    (at) => distance(at, marker) - UNITS[key].base,
                ),
            );
            expect(nearest, key).toBeLessThanOrEqual(3);
        }

        for (const [key, at] of pairs(TABLES.afterRuns)) {
            expect(distance(at, marker), key).toBeGreaterThan(4.5);
        }
    });
});

describe('the example dice', () => {
    const target = (value: string): number => parseInt(value, 10);

    /** Which unit, phase and number of models each attack stands for. */
    const fights: [AttackKey, UnitKey, string, number, UnitKey][] = [
        ['marinesShoot', 'marines', 'Assault', 3, 'roaches'],
        ['maraudersShoot', 'marauders', 'Assault', 2, 'roaches'],
        ['maraudersStrike', 'marauders', 'Combat', 2, 'roaches'],
        ['roachesStrike', 'roaches', 'Combat', 2, 'marauders'],
    ];

    it.each(fights)(
        '%s follows the unit cards',
        (key, attacker, phase, models, defender) => {
            const script: (typeof ATTACKS)[AttackKey] & {
                surge?: { type: string; matches: boolean };
                evade?: number;
            } = ATTACKS[key];
            const used = weapon(attacker, phase);
            const { stats, combat_tags: tags } = profile(defender);

            expect(script.weapon).toContain(used.name);
            expect(script.hits).toHaveLength(models * Number(used.roa));
            expect(script.toHit).toBe(target(used.hit));
            expect(script.armour).toBe(target(stats.armour));
            expect(script.surge !== undefined).toBe(used.surge_dice === 'D3');

            if (script.surge) {
                expect(script.surge.type).toBe(used.surge);
                expect(script.surge.matches).toBe(tags.includes(used.surge));
            }

            if (script.evade) {
                expect(script.evade).toBe(target(stats.evade));
            }
        },
    );

    it('follows the Roach card for Devastating Charge', () => {
        expect(ability('roaches', 'Devastating Charge').text).toContain(
            'IMPACT (2) 4+',
        );
        expect(ATTACKS.roachImpact.hits).toHaveLength(3 * 2);
        expect(ATTACKS.roachImpact.toHit).toBe(4);
        expect(weapon('marauders', 'Assault').keywords).toBe(
            'PIERCE Armoured (2)',
        );
        expect(ATTACKS.maraudersShoot.damage).toBe(2);
    });

    it.each(Object.keys(ATTACKS) as AttackKey[])(
        '%s rolls as many dice as each stage has',
        (key) => {
            const script: {
                toHit: number;
                hits: number[];
                saves: number[];
                armour: number;
                surge?: { roll: number; matches: boolean };
                evade?: number;
                dodges?: number[];
            } = ATTACKS[key];
            const hits = script.hits.filter((die) => die >= script.toHit);
            const surge = script.surge?.matches ? d3(script.surge.roll) : 0;
            const failed = script.saves.filter((die) => die < script.armour);

            expect(script.saves).toHaveLength(hits.length - surge);

            if (script.evade) {
                expect(script.dodges).toHaveLength(surge + failed.length);
            }
        },
    );

    it('adds up to the damage and models the story shows', () => {
        const hp = (key: UnitKey) => Number(profile(key).stats.hit_points);

        for (const step of STEPS.filter((s) => s.attack)) {
            const hit: UnitKey = step.attack!.startsWith('roach')
                ? 'marauders'
                : 'roaches';
            const models = (moment: typeof step.moment) =>
                (TABLES[moment!.table] as Formation)[hit]!.length;
            const left = applyDamage(
                models(step.moment),
                hp(hit),
                step.moment!.damage?.[hit] ?? 0,
                playAttack(ATTACKS[step.attack!]).damage,
            );

            expect(left, step.id).toEqual({
                models: models(step.after),
                damage: step.after!.damage![hit],
            });
        }
    });

    it('keeps the Roaches at 1 supply with two left, and 0 with one', () => {
        expect(supply('roaches', 2)).toBe(1);
        expect(supply('roaches', 1)).toBe(0);
    });
});

describe('the steps', () => {
    it('go through every chapter in order, with unique names', () => {
        const order = STEPS.map((step) =>
            CHAPTERS.findIndex((chapter) => chapter.key === step.chapter),
        );

        expect(order).toEqual([...order].sort((a, b) => a - b));
        expect(new Set(order).size).toBe(CHAPTERS.length);
        expect(new Set(STEPS.map((step) => step.id)).size).toBe(STEPS.length);
    });

    it('continue where the step before ended', () => {
        STEPS.forEach((step, i) => {
            const before = STEPS[i - 1];

            if (step.attack && before?.attack) {
                expect(step.moment, step.id).toEqual(before.after);
            }
        });
    });

    it('never move a unit without telling: whoever changes place is in focus', () => {
        const battle = STEPS.filter((step) => step.moment && !step.example);

        battle.slice(1).forEach((step, i) => {
            const before = battle[i].after ?? battle[i].moment!;
            const from: Formation = TABLES[before.table];
            const to: Formation = TABLES[step.moment!.table];

            for (const key of UNIT_KEYS) {
                if (JSON.stringify(from[key]) !== JSON.stringify(to[key])) {
                    expect(step.focus, `${step.id}: ${key}`).toContain(key);
                }
            }

            // Damage only comes from dice, so a step starts with what was there.
            expect(step.moment!.damage, step.id).toEqual(before.damage);
        });

        expect(
            STEPS.filter((step) => step.moment?.table === 'markerExample'),
        ).toEqual(STEPS.filter((step) => step.example));
    });

    it('list the terrain that is on the table', () => {
        for (const { kind, count } of GEAR.terrain) {
            expect(
                TERRAIN.filter((piece) => piece.kind === kind),
                kind,
            ).toHaveLength(count);
        }
    });

    it('speak to both players when two people play', () => {
        expect(Object.keys(DUO)).toEqual(STEPS.map((step) => step.id));

        for (const step of STEPS) {
            const { text, turns = [] } = DUO[step.id];

            // "You" is both of them, so nothing in the text belongs to one player.
            expect(text.join(' '), step.id).not.toMatch(
                /your (Marines|Marauders|Medics|Roaches|Zerglings|Queen)/i,
            );

            // Whoever's units move, and both sides of every attack, have something to do.
            const sides = new Set(turns.map((turn) => turn.side));

            for (const key of step.example ? [] : (step.focus ?? [])) {
                expect(sides, step.id).toContain(
                    UNITS[key].side === 'you' ? 'terran' : 'zerg',
                );
            }
        }
    });

    it('name the players for each screen', () => {
        const names = MODES.map(({ key }) => {
            const { attacker, defender } = nameSides(ATTACKS.marinesShoot, key);

            return [attacker, defender];
        });

        expect(names).toEqual([
            ['You', 'Zerg player'],
            ['Terran player', 'Zerg player'],
            ['You', 'Zerg player'],
            ['Terran player', 'You'],
        ]);
    });

    it('count the supply on the table', () => {
        for (const step of STEPS.filter((s) => s.supply)) {
            const moment = step.after ?? step.moment!;
            const total = (side: 'you' | 'opponent') =>
                UNIT_KEYS.filter((key) => UNITS[key].side === side).reduce(
                    (sum, key) => {
                        const models =
                            (TABLES[moment.table] as Formation)[key]?.length ??
                            0;

                        return sum + (models ? supply(key, models) : 0);
                    },
                    0,
                );

            expect(step.supply, step.id).toEqual([
                total('you'),
                total('opponent'),
            ]);
        }
    });

    it('have one right answer per question', () => {
        for (const { id, quiz } of STEPS) {
            if (quiz) {
                expect(
                    quiz.options.filter((option) => option.correct),
                    id,
                ).toHaveLength(1);
            }
        }
    });

    it('match the mission and the Marine card', () => {
        const { skirmish } = missions.find(
            (m) => m.slug === 'frontlines',
        )!.sides;
        expect(skirmish).toMatchObject({
            starting_supply: SUPPLY_POOL,
            supply_per_round: 1,
            game_length: 5,
            instant_win_lead: 8,
        });

        const { stats } = profile('marines');
        const facts = STEPS.find((step) => step.card)!.card!.facts;
        expect(facts.slice(0, 5).map((fact) => fact.value)).toEqual([
            stats.speed,
            stats.armour,
            stats.evade,
            stats.hit_points,
            stats.size,
        ]);
    });
});
