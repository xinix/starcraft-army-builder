/**
 * The dice of the tutorial's attacks. The rolls are fixed, so the story always continues the
 * same way; what each roll leads to is worked out here with the real rules (rulebook 8.7.4).
 */
export type AttackScript = {
    attacker: string;
    defender: string;
    /** Name of the weapon or ability. */
    weapon: string;
    toHit: number;
    hits: number[];
    /** Only when the weapon has a Surge die: the D6 rolled for it, and whether the target's tag matches. */
    surge?: { roll: number; type: string; matches: boolean };
    armour: number;
    saves: number[];
    evade?: number;
    /** Why there is no Evade Roll, where the story should say so. */
    noEvade?: string;
    dodges?: number[];
    damage: number;
};

export type Die = { value: number; success: boolean };

export type AttackStage = {
    key: 'hit' | 'surge' | 'armour' | 'evade' | 'damage';
    title: string;
    /** The button that starts this stage. */
    action: string;
    who: string;
    target: string;
    dice: Die[];
    result: string;
};

export type Attack = { stages: AttackStage[]; damage: number };

const count = (n: number, one: string, many = `${one}s`): string =>
    `${n} ${n === 1 ? one : many}`;

const roll = (values: number[], target: number): Die[] =>
    values.map((value) => ({ value, success: value >= target }));

/** A D3 is a D6, halved and rounded up. */
export const d3 = (value: number): number => Math.ceil(value / 2);

const passed = (dice: Die[]): number =>
    dice.filter((die) => die.success).length;

export function playAttack(script: AttackScript): Attack {
    const hitDice = roll(script.hits, script.toHit);
    const hits = passed(hitDice);
    const surge = script.surge?.matches
        ? Math.min(d3(script.surge.roll), hits)
        : 0;
    const armourDice = roll(script.saves, script.armour);
    const pool = surge + armourDice.length - passed(armourDice);
    const evadeDice = script.evade
        ? roll(script.dodges ?? [], script.evade)
        : [];
    const through = pool - passed(evadeDice);
    const damage = through * script.damage;

    const stages: AttackStage[] = [
        {
            key: 'hit',
            title: 'Roll to hit',
            action: 'Roll to hit',
            who: script.attacker,
            target: `${script.toHit}+ hits`,
            dice: hitDice,
            result: count(hits, 'hit'),
        },
    ];

    if (script.surge) {
        const { roll: value, type, matches } = script.surge;

        stages.push({
            key: 'surge',
            title: 'Surge die',
            action: 'Check the Surge die',
            who: script.attacker,
            target: `D3 against ${type}`,
            dice: [{ value, success: matches }],
            result: matches
                ? `D3 result ${d3(value)}: ${count(surge, 'hit skips', 'hits skip')} the Armour Roll`
                : `The target is not ${type}, so ignore it`,
        });
    }

    stages.push({
        key: 'armour',
        title: 'Armour Roll',
        action: 'Roll for armour',
        who: script.defender,
        target: `${script.armour}+ saves`,
        dice: armourDice,
        result:
            `${passed(armourDice)} saved, ${armourDice.length - passed(armourDice)} failed` +
            (surge ? `. With Surge: ${pool} in the Damage Pool` : ''),
    });

    if (script.evade) {
        stages.push({
            key: 'evade',
            title: 'Evade Roll',
            action: 'Roll to evade',
            who: script.defender,
            target: `${script.evade}+ evades`,
            dice: evadeDice,
            result: `${passed(evadeDice)} evaded, ${through} left`,
        });
    } else if (script.noEvade) {
        stages.push({
            key: 'evade',
            title: 'Evade Roll',
            action: 'Is there an Evade Roll?',
            who: script.defender,
            target: 'only when a rule gives it',
            dice: [],
            result: script.noEvade,
        });
    }

    stages.push({
        key: 'damage',
        title: 'Damage',
        action: 'Work out the damage',
        who: script.defender,
        target: `${count(through, 'die', 'dice')} × ${script.damage}`,
        dice: [],
        result: `${damage} damage`,
    });

    return { stages, damage };
}

/** What a unit has left after damage, removing whole models first. */
export function applyDamage(
    models: number,
    hitPoints: number,
    before: number,
    damage: number,
): { models: number; damage: number } {
    const total = before + damage;
    const lost = Math.min(models, Math.floor(total / hitPoints));

    return {
        models: models - lost,
        damage: lost === models ? 0 : total - lost * hitPoints,
    };
}

export const ATTACKS = {
    marinesShoot: {
        attacker: 'You',
        defender: 'Zerg player',
        weapon: 'C-14 Rifle, 3 Marines × 2 dice',
        toHit: 3,
        hits: [5, 3, 1, 6, 2, 4],
        surge: { roll: 5, type: 'Light', matches: false },
        armour: 3,
        saves: [6, 2, 4, 3],
        noEvade: 'No: the Roaches are not engaged and not burrowed',
        damage: 1,
    },
    roachImpact: {
        attacker: 'Zerg player',
        defender: 'You',
        weapon: 'Devastating Charge, 3 Roaches × 2 dice',
        toHit: 4,
        hits: [5, 2, 4, 1, 6, 3],
        armour: 4,
        saves: [4, 6, 2],
        damage: 1,
    },
    maraudersShoot: {
        attacker: 'You',
        defender: 'Zerg player',
        weapon: 'Quad K12, 2 Marauders × 3 dice',
        toHit: 3,
        hits: [6, 3, 5, 1, 4, 2],
        surge: { roll: 4, type: 'Armoured', matches: true },
        armour: 3,
        saves: [5, 2],
        evade: 5,
        dodges: [3, 5, 1],
        damage: 2,
    },
    maraudersStrike: {
        attacker: 'You',
        defender: 'Zerg player',
        weapon: 'Strike, 2 Marauders × 2 dice',
        toHit: 4,
        hits: [5, 1, 4, 6],
        armour: 3,
        saves: [3, 4, 2],
        damage: 1,
    },
    roachesStrike: {
        attacker: 'Zerg player',
        defender: 'You',
        weapon: 'Claws, 2 Roaches × 2 dice',
        toHit: 4,
        hits: [4, 2, 6, 5],
        armour: 4,
        saves: [5, 1, 3],
        damage: 1,
    },
} satisfies Record<string, AttackScript>;

export type AttackKey = keyof typeof ATTACKS;
