/**
 * The army building rules (rulebook 9.1 and 9.2, plus faction card passives).
 *
 * The server applies the same rules in app/Support/Army/ArmyValidator.php when a list is saved;
 * keep the messages in step so the player sees the same wording before and after saving.
 */
import { ARMY_SLOTS } from '@/types/army';
import type {
    ArmyDraft,
    ArmySlot,
    Catalog,
    CardCategory,
    DraftUnit,
    Faction,
    SlotCounts,
    TacticalCard,
    Unit,
    UnitComposition,
} from '@/types/army';

type Tagged = { tags: string[]; combat_tags?: string[] };

export type SlotBreakdown = Record<
    ArmySlot,
    { faction: number; buildings: number; total: number; used: number }
>;

export type CardRequirement = {
    category: CardCategory;
    count: number;
    have: number;
    met: boolean;
};

const capitalise = (value: string): string =>
    value.charAt(0).toUpperCase() + value.slice(1);

export const emptySlots = (): SlotCounts => ({
    core: 0,
    elite: 0,
    support: 0,
    air: 0,
    hero: 0,
});

/**
 * Whether a faction card passive lets this unit in from another faction, such as Stukov's
 * Forces taking units with the Terran tag and both Ground and Mechanical combat tags.
 */
export function isAllied(card: Tagged, faction: Faction): boolean {
    const rule = faction.allied_units;

    return (
        rule !== null &&
        card.combat_tags !== undefined &&
        card.tags.includes(rule.faction_tag) &&
        rule.combat_tags.every((tag) => card.combat_tags!.includes(tag))
    );
}

/** The faction tags the faction card covers for this card: its own, plus the allied faction's tag. */
function tagsAllowedBy(card: Tagged, faction: Faction): string[] {
    return isAllied(card, faction)
        ? [...faction.tags, faction.allied_units!.faction_tag]
        : faction.tags;
}

/** Every tag on the card must also appear on the faction card (rulebook 9.1.2). */
export function isAllowed(card: Tagged, faction: Faction): boolean {
    const allowed = tagsAllowedBy(card, faction);

    return card.tags.every((tag) => allowed.includes(tag));
}

export function missingTag(card: Tagged, faction: Faction): string | null {
    const allowed = tagsAllowedBy(card, faction);

    return card.tags.find((tag) => !allowed.includes(tag)) ?? null;
}

export function createArmyRules(catalog: Catalog) {
    const factions = new Map(catalog.factions.map((f) => [f.slug, f]));
    const cards = new Map(catalog.tactical_cards.map((c) => [c.slug, c]));
    const units = new Map(catalog.units.map((u) => [u.slug, u]));
    const missions = new Map(catalog.missions.map((m) => [m.slug, m]));
    const deployments = new Map(catalog.deployments.map((d) => [d.slug, d]));

    const faction = (draft: ArmyDraft): Faction => factions.get(draft.faction)!;
    const card = (slug: string): TacticalCard => cards.get(slug)!;
    const unit = (slug: string): Unit => units.get(slug)!;

    function composition(entry: DraftUnit): UnitComposition | undefined {
        return unit(entry.unit).compositions.find(
            (c) => c.id === entry.composition,
        );
    }

    function unitCost(entry: DraftUnit): number {
        const definition = unit(entry.unit);
        const comp = composition(entry);

        if (!comp) {
            return 0;
        }

        const position = definition.compositions.indexOf(comp);
        const upgrades = definition.upgrades
            .filter((u) => entry.upgrades.includes(u.id))
            .reduce((sum, u) => sum + (u.costs[position] ?? u.costs[0]), 0);

        return comp.mineral_cost + upgrades;
    }

    const supply = (entry: DraftUnit): number =>
        composition(entry)?.supply ?? 0;

    const gasUsed = (draft: ArmyDraft): number =>
        draft.tactical_cards.reduce(
            (sum, slug) => sum + card(slug).gas_cost,
            0,
        );

    const mineralsUsed = (draft: ArmyDraft): number =>
        draft.units.reduce((sum, entry) => sum + unitCost(entry), 0);

    const limits = (draft: ArmyDraft) => catalog.scales[draft.scale];

    /** Slots from the faction card plus every tactical card (9.1.5), and slots filled by units (9.1.6). */
    function slots(draft: ArmyDraft): SlotBreakdown {
        const f = faction(draft);

        return Object.fromEntries(
            ARMY_SLOTS.map((slot) => {
                const buildings = draft.tactical_cards.reduce(
                    (sum, slug) => sum + card(slug).slots[slot],
                    0,
                );
                const used = draft.units
                    .filter((entry) => unit(entry.unit).army_slot === slot)
                    .reduce((sum, entry) => sum + supply(entry), 0);

                return [
                    slot,
                    {
                        faction: f.slots[slot],
                        buildings,
                        total: f.slots[slot] + buildings,
                        used,
                    },
                ];
            }),
        ) as SlotBreakdown;
    }

    /** Indexes of units that do not fit, counting in recruitment order. */
    function unitsWithoutSlot(draft: ArmyDraft): Set<number> {
        const left = Object.fromEntries(
            Object.entries(slots(draft)).map(([slot, s]) => [slot, s.total]),
        ) as SlotCounts;
        const misfits = new Set<number>();

        draft.units.forEach((entry, index) => {
            const slot = unit(entry.unit).army_slot;
            const needed = supply(entry);

            if (left[slot] >= needed) {
                left[slot] -= needed;
            } else {
                misfits.add(index);
            }
        });

        return misfits;
    }

    function requirement(draft: ArmyDraft): CardRequirement | null {
        const required = faction(draft).required_card;

        if (!required) {
            return null;
        }

        const have = draft.tactical_cards.filter(
            (slug) => card(slug).category === required.category,
        ).length;

        return { ...required, have, met: have === required.count };
    }

    /** Why a tactical card cannot be added right now, or null when it can. */
    function cardBlock(
        draft: ArmyDraft,
        candidate: TacticalCard,
    ): string | null {
        const f = faction(draft);
        const required = f.required_card;

        if (!isAllowed(candidate, f)) {
            return `Requires faction tag: ${missingTag(candidate, f)}`;
        }

        if (
            candidate.is_unique &&
            draft.tactical_cards.includes(candidate.slug)
        ) {
            return 'Unique: only one copy allowed.';
        }

        if (candidate.category !== 'tactical') {
            if (required?.category !== candidate.category) {
                return `${f.name} cannot take ${capitalise(candidate.category)} cards.`;
            }

            if ((requirement(draft)?.have ?? 0) >= required.count) {
                return `Only ${required.count} ${capitalise(candidate.category)} card allowed.`;
            }
        }

        if (gasUsed(draft) + candidate.gas_cost > limits(draft).gas) {
            return 'Not enough vespene gas.';
        }

        return null;
    }

    /** Why a unit cannot be recruited at its smallest composition, or null when it can. */
    function unitBlock(draft: ArmyDraft, candidate: Unit): string | null {
        const f = faction(draft);
        const smallest = candidate.compositions[0];
        const slot = slots(draft)[candidate.army_slot];

        if (!isAllowed(candidate, f)) {
            return `Requires faction tag: ${missingTag(candidate, f)}`;
        }

        if (
            candidate.is_unique &&
            draft.units.some((u) => u.unit === candidate.slug)
        ) {
            return 'Unique: already in the army.';
        }

        if (slot.used + smallest.supply > slot.total) {
            return `Not enough ${candidate.army_slot} slots.`;
        }

        if (
            mineralsUsed(draft) + smallest.mineral_cost >
            limits(draft).minerals
        ) {
            return 'Not enough minerals.';
        }

        return null;
    }

    /** Everything that stops the list from being saved; mirrors ArmyValidator on the server. */
    function errors(draft: ArmyDraft): string[] {
        const f = faction(draft);
        const found: string[] = [];
        const req = requirement(draft);

        if (draft.name.trim() === '') {
            found.push('Give the army list a name.');
        }

        if (gasUsed(draft) > limits(draft).gas) {
            found.push(
                `Tactical cards cost ${gasUsed(draft)} vespene gas; the limit is ${limits(draft).gas}.`,
            );
        }

        if (req && !req.met) {
            found.push(
                `${f.name} must include exactly ${req.count} ${capitalise(req.category)} card.`,
            );
        }

        if (draft.units.length === 0) {
            found.push('Recruit at least one unit.');
        }

        if (mineralsUsed(draft) > limits(draft).minerals) {
            found.push(
                `Units and upgrades cost ${mineralsUsed(draft)} minerals; the limit is ${limits(draft).minerals}.`,
            );
        }

        for (const [slot, s] of Object.entries(slots(draft))) {
            if (s.used > s.total) {
                found.push(
                    `Units fill ${s.used} ${slot} slots; only ${s.total} are available.`,
                );
            }
        }

        if (new Set(draft.missions).size !== 2) {
            found.push('Bring 2 different Mission cards.');
        }

        if (new Set(draft.deployments).size !== 2) {
            found.push('Bring 2 different Deployment cards.');
        }

        for (const slug of draft.deployments) {
            const deployment = deployments.get(slug)!;

            if (deployment.scale !== draft.scale) {
                found.push(
                    `${deployment.name} is a ${capitalise(deployment.scale)} layout.`,
                );
            }
        }

        return found;
    }

    return {
        factions,
        cards,
        units,
        missions,
        deployments,
        faction,
        card,
        unit,
        composition,
        unitCost,
        supply,
        gasUsed,
        mineralsUsed,
        limits,
        slots,
        unitsWithoutSlot,
        requirement,
        cardBlock,
        unitBlock,
        errors,
    };
}

export type ArmyRules = ReturnType<typeof createArmyRules>;
