import { statCard, tokenCard } from '@/lib/armySheet';
import type { StatCard } from '@/lib/armySheet';
import type { CardAbility, Race } from '@/types/army';
import type { PlayArmy } from '@/types/play';

/** A unit, or a token that acts like one, in the shape the game rules need. */
export type PlayUnit = {
    id: string;
    slug: string;
    /** Copies of the same unit get a letter, so "Marauder B" is always the same one. */
    name: string;
    /** Comes from an ability during the game instead of from Reserves. */
    token: boolean;
    /** What brings a token, e.g. "Raven". */
    source: string | null;
    models: number;
    hitPoints: number;
    /** Extra hit points of the first model. */
    shield: number;
    brackets: [models: number, supply: number][];
    /** Its supply doesn't count toward the pool (Medics with Advanced Medic Facilities). */
    outsidePool: boolean;
    /** Structures are never activated. */
    structure: boolean;
    /** Leaves the table when the round ends. */
    timed: boolean;
    card: StatCard;
};

export type PlayCard = {
    id: string;
    slug: string;
    name: string;
    abbreviation: string;
    faction: boolean;
    abilities: CardAbility[];
    /** CP, BM or PE this card gives when exhausted. */
    resource: number;
    /** Passive cards such as creep are never exhausted. */
    exhaustible: boolean;
};

export type Roster = {
    units: PlayUnit[];
    cards: PlayCard[];
    resourceName: 'CP' | 'BM' | 'PE';
};

const RESOURCE_NAMES = { terran: 'CP', zerg: 'BM', protoss: 'PE' } as const;

/** The number in "2 CP"; "X CP" means the player chooses how much to spend. */
export function costAmount(cost: string | null): number | 'X' {
    const amount = cost?.split(' ')[0] ?? '0';

    return amount === 'X' ? 'X' : Number(amount) || 0;
}

/** Every unit in a race's army pays with that race's resource, also Terran units in Stukov's Forces. */
export const resourceName = (race: Race) => RESOURCE_NAMES[race];

const number = (value: string | undefined): number => Number(value) || 0;
const letter = (index: number): string => String.fromCharCode(65 + index);
/** The cards spell both "Defense" and "Defence". */
const spelling = (text: string): string =>
    text.toLowerCase().replaceAll('defence', 'defense');

function hitPointBonus(card: StatCard): number {
    return card.phases
        .flatMap((phase) => phase.abilities)
        .reduce(
            (sum, ability) =>
                sum +
                number(
                    /Increase this Unit's Hit Points characteristic by (\d+)/.exec(
                        ability.text,
                    )?.[1],
                ),
            0,
        );
}

const has = (card: StatCard, name: string): boolean =>
    card.phases.some((phase) =>
        phase.abilities.some((ability) => ability.name === name),
    );

export function buildRoster(army: PlayArmy): Roster {
    const cards: PlayCard[] = [
        { ...army.faction, faction: true, id: 'faction' },
        ...army.tactical_cards.map((card, i) => ({
            ...card,
            faction: false,
            id: `card-${i}`,
        })),
    ].map(({ id, slug, name, abbreviation, faction, abilities }) => {
        const amounts = abilities.map((ability) => costAmount(ability.cost));
        const resource = Math.max(
            0,
            ...amounts.map((amount) => (amount === 'X' ? 0 : amount)),
        );

        return {
            id,
            slug,
            name,
            abbreviation,
            faction,
            abilities,
            resource,
            exhaustible:
                resource > 0 ||
                abilities.some((ability) => ability.type !== 'Passive'),
        };
    });

    const units: PlayUnit[] = [];

    army.units.forEach((unit, i) => {
        const card = statCard(unit);

        if (!card) {
            return;
        }

        const hitPoints = number(card.stats.hit_points) + hitPointBonus(card);
        const copies = army.units.filter((other) => other.slug === unit.slug);

        units.push({
            id: `unit-${i}`,
            slug: unit.slug,
            name:
                copies.length > 1
                    ? `${unit.name} ${letter(copies.indexOf(unit))}`
                    : unit.name,
            token: false,
            source: null,
            models: unit.models,
            hitPoints,
            shield: number(card.stats.shield),
            brackets: unit.profile?.supply_brackets ?? [
                [unit.models, unit.supply],
            ],
            outsidePool: has(card, 'Advanced Medic Facilities'),
            structure: false,
            timed: false,
            card: {
                ...card,
                stats: { ...card.stats, hit_points: String(hitPoints) },
            },
        });
    });

    army.tokens.forEach((token) => {
        const card = tokenCard(token);
        const brackets = token.supply_brackets;
        // A morph sets one model; other tokens arrive with every model on their card.
        const models = token.sources.includes('Cocoon')
            ? 1
            : (brackets.at(-1)?.[0] ?? 1);
        const summon = cards
            .flatMap((source) => source.abilities)
            .find((ability) =>
                spelling(ability.text).includes(spelling(token.name)),
            );

        units.push({
            id: `token-${token.slug}`,
            slug: token.slug,
            name: token.name,
            token: true,
            source: token.sources.join(', '),
            models,
            hitPoints: number(card.stats.hit_points),
            shield: number(card.stats.shield),
            brackets,
            outsidePool: false,
            structure: has(card, 'Structure'),
            timed:
                has(card, 'Timed Life') ||
                (summon?.text.includes(
                    'Remove this Unit at the End of the Round',
                ) ??
                    false),
            card: { ...card, models },
        });
    });

    return { units, cards, resourceName: resourceName(army.faction.race) };
}
