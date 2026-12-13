import { PHASES } from '@/types/sheet';
import type {
    Ability,
    Phase,
    SheetUnit,
    StatProfile,
    UnitStats,
    Weapon,
} from '@/types/sheet';

export type CardWeapon = Weapon & {
    /** Name of the upgrade that adds this weapon. */
    upgrade: string | null;
    /** Weapon a specialist upgrade swaps on some models; the original stays for the rest. */
    replaces: string | null;
};

export type CardAbility = Ability & { upgrade: string | null };

export type CardPhase = {
    phase: Phase;
    weapons: CardWeapon[];
    abilities: CardAbility[];
};

/** One stat card on the sheet: a unit as fielded, with its upgrades folded in. */
export type StatCard = {
    key: string;
    name: string;
    /** How many identical copies of this unit the army fields. */
    copies: number;
    models: number;
    supply: number;
    stats: UnitStats;
    combat_tags: string[];
    role: string | null;
    base: string | null;
    upgrades: string[];
    phases: CardPhase[];
};

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * Fold the chosen upgrades into a unit's stat card. An upgrade that replaces a weapon for the
 * whole unit takes that weapon's place; a specialist upgrade only arms some models, so the
 * original weapon stays on the card next to it.
 */
export function statCard(unit: SheetUnit): StatCard | null {
    const profile = unit.profile;

    if (!profile) {
        return null;
    }

    const phases = new Map<Phase, CardPhase>(
        PHASES.map((phase) => [phase, { phase, weapons: [], abilities: [] }]),
    );

    for (const section of profile.phases) {
        const target = phases.get(section.phase)!;
        target.weapons.push(
            ...section.weapons.map((weapon) => ({
                ...weapon,
                upgrade: null,
                replaces: null,
            })),
        );
        target.abilities.push(
            ...section.abilities.map((ability) => ({
                ...ability,
                upgrade: null,
            })),
        );
    }

    for (const upgrade of unit.upgrades) {
        const added = upgrade.profile;

        if (!added) {
            continue;
        }

        const target = phases.get(added.phase)!;

        for (const weapon of added.weapons) {
            const replaces = weapon.replaces ?? upgrade.replaces;

            if (replaces && !upgrade.is_specialist) {
                // A full swap: the replaced profile leaves the card, wherever it was listed.
                for (const section of phases.values()) {
                    section.weapons = section.weapons.filter(
                        (existing) =>
                            existing.upgrade !== null ||
                            !same(existing.name, replaces),
                    );
                }
            }

            target.weapons.push({
                ...weapon,
                upgrade: upgrade.name,
                replaces: upgrade.is_specialist ? replaces : null,
            });
        }

        target.abilities.push(
            ...added.abilities.map((ability) => ({
                ...ability,
                upgrade: upgrade.name,
            })),
        );
    }

    const upgrades = unit.upgrades.map((upgrade) => upgrade.name);

    return {
        key: [unit.name, unit.models, ...[...upgrades].sort()].join('|'),
        name: unit.name,
        copies: 1,
        models: unit.models,
        supply: unit.supply,
        stats: profile.stats,
        combat_tags: profile.combat_tags,
        role: profile.role,
        base: profile.base,
        upgrades,
        phases: [...phases.values()].filter(
            (section) => section.weapons.length || section.abilities.length,
        ),
    };
}

/** Stat cards for the whole army, one per distinct unit set-up, in army order. */
export function statCards(units: SheetUnit[]): StatCard[] {
    const cards = new Map<string, StatCard>();

    for (const unit of units) {
        const card = statCard(unit);

        if (!card) {
            continue;
        }

        const existing = cards.get(card.key);

        if (existing) {
            existing.copies++;
        } else {
            cards.set(card.key, card);
        }
    }

    return [...cards.values()];
}

/** The stat card of a token, in the same shape as a unit's. */
export function tokenCard(token: StatProfile & { name: string }): StatCard {
    return {
        key: `token|${token.name}`,
        name: token.name,
        copies: 1,
        models: 1,
        supply: 0,
        stats: token.stats,
        combat_tags: token.combat_tags,
        role: token.role,
        base: token.base,
        upgrades: [],
        phases: PHASES.map((phase) => {
            const section = token.phases.find((p) => p.phase === phase);

            return {
                phase,
                weapons: (section?.weapons ?? []).map((weapon) => ({
                    ...weapon,
                    upgrade: null,
                    replaces: null,
                })),
                abilities: (section?.abilities ?? []).map((ability) => ({
                    ...ability,
                    upgrade: null,
                })),
            };
        }).filter(
            (section) => section.weapons.length || section.abilities.length,
        ),
    };
}
