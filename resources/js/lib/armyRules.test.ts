import { describe, expect, it } from 'vite-plus/test';
import { createArmyRules, isAllowed, missingTag } from '@/lib/armyRules';
import { catalog } from '@/lib/testCatalog';
import { ARMY_SLOTS } from '@/types/army';
import type { ArmyDraft, DraftUnit } from '@/types/army';

const data = catalog();
const rules = createArmyRules(data);

function unit(
    slug: string,
    composition = 0,
    upgrades: string[] = [],
): DraftUnit {
    const definition = rules.unit(slug);

    return {
        unit: slug,
        composition: definition.compositions[composition].id,
        upgrades: definition.upgrades
            .filter((u) => upgrades.includes(u.name))
            .map((u) => u.id),
    };
}

/** Rulebook army building example (p. 75) at Cost Table 11.2026 prices. */
const raynorsRaiders = (): ArmyDraft => ({
    name: "Raynor's Raiders",
    faction: 'raynors-raiders',
    scale: 'standard',
    tactical_cards: [
        'barracks',
        'barracks-proxy',
        'factory',
        'orbital-command',
        'academy',
        'engineering-bay',
    ],
    units: [
        unit('marine', 1, ['Combat Shield', 'Grenades – Frag']),
        unit('marine', 1),
        unit('marine', 0, ['AGG-12', 'Rocket Launcher']),
        unit('marauder', 1),
        unit('marauder', 0),
        unit('raynor'),
        unit('medic', 0, ['Stabilizer Medpacks']),
        unit('medic'),
        unit('goliath'),
    ],
    missions: ['supply-drop', 'gather'],
    deployments: ['acropolis', 'proving-grounds'],
});

describe('army rules', () => {
    it('matches the slot totals of the rulebook example', () => {
        const slots = rules.slots(raynorsRaiders());

        expect(
            Object.fromEntries(
                ARMY_SLOTS.map((s) => [
                    s,
                    `${slots[s].used}/${slots[s].total}`,
                ]),
            ),
        ).toEqual({
            core: '8/8',
            elite: '2/2',
            support: '2/3',
            air: '0/1',
            hero: '1/1',
        });
    });

    it('prices the example army with upgrades', () => {
        const draft = raynorsRaiders();

        expect(rules.gasUsed(draft)).toBe(195);
        expect(rules.mineralsUsed(draft)).toBe(1870);
        expect(rules.errors(draft)).toEqual([]);
    });

    it('blocks cards that would exceed the gas limit', () => {
        expect(rules.cardBlock(raynorsRaiders(), rules.card('barracks'))).toBe(
            'Not enough vespene gas.',
        );
    });

    it('allows only one copy of a Unique card', () => {
        const draft = { ...raynorsRaiders(), tactical_cards: ['academy'] };

        expect(rules.cardBlock(draft, rules.card('academy'))).toBe(
            'Unique: only one copy allowed.',
        );
        expect(rules.cardBlock(draft, rules.card('barracks'))).toBeNull();
    });

    it('needs every tag of the card on the faction card', () => {
        const draft = {
            ...raynorsRaiders(),
            faction: 'terran-armed',
            units: [],
        };

        expect(rules.unitBlock(draft, rules.unit('rr-marine'))).toBe(
            "Requires faction tag: Raynor's Raiders",
        );
        expect(rules.unitBlock(draft, rules.unit('raynor'))).toBe(
            'Not enough hero slots.',
        );
    });

    it("lets Stukov's Forces take Terran Ground + Mechanical units", () => {
        const draft: ArmyDraft = {
            name: 'Ashes of the UED',
            faction: 'stukovs-forces',
            scale: 'skirmish',
            tactical_cards: ['heal-path', 'hydra-den'],
            units: [unit('stukov'), unit('goliath')],
            missions: ['supply-drop', 'frontlines'],
            deployments: ['agria-valley', 'dirt-side'],
        };
        const stukov = rules.factions.get('stukovs-forces')!;

        expect(isAllowed(rules.unit('goliath'), stukov)).toBe(true);
        expect(rules.unitBlock(draft, rules.unit('siege-tank'))).toBeNull();
        // Biological, and Flying: both miss a combat tag the passive asks for.
        expect(rules.unitBlock(draft, rules.unit('marine'))).toBe(
            'Requires faction tag: Terran',
        );
        expect(rules.unitBlock(draft, rules.unit('raven'))).toBe(
            'Requires faction tag: Terran',
        );
        expect(rules.errors(draft)).toEqual([]);
    });

    it('keeps Terran Ground + Mechanical units out of other Zerg factions', () => {
        const swarm = rules.factions.get('kerrigans-swarm')!;

        expect(isAllowed(rules.unit('goliath'), swarm)).toBe(false);
        expect(missingTag(rules.unit('siege-tank'), swarm)).toBe('Terran');
    });

    it('requires exactly one Creep card for the Zerg swarms', () => {
        const draft: ArmyDraft = {
            name: 'Swarm',
            faction: 'kerrigans-swarm',
            scale: 'skirmish',
            tactical_cards: ['evo'],
            units: [unit('zergling')],
            missions: ['supply-drop', 'frontlines'],
            deployments: ['agria-valley', 'dirt-side'],
        };

        expect(rules.requirement(draft)).toMatchObject({
            category: 'creep',
            have: 0,
            met: false,
        });
        expect(rules.cardBlock(draft, rules.card('react-creep'))).toBe(
            "Requires faction tag: Zagara's Swarm",
        );

        draft.tactical_cards.push('malig-creep');

        expect(rules.requirement(draft)?.met).toBe(true);
        expect(rules.cardBlock(draft, rules.card('accel-creep'))).toBe(
            'Only 1 Creep card allowed.',
        );
        expect(rules.errors(draft)).toEqual([]);
    });

    it('marks the units that no longer fit when a building is removed', () => {
        const draft = raynorsRaiders();
        draft.tactical_cards = draft.tactical_cards.filter(
            (slug) => slug !== 'barracks-proxy',
        );

        expect([...rules.unitsWithoutSlot(draft)]).toEqual([3]);
        expect(rules.errors(draft)).toContain(
            'Units fill 8 core slots; only 6 are available.',
        );
    });

    it('needs two different mission and deployment cards of the right scale', () => {
        const draft = {
            ...raynorsRaiders(),
            missions: ['supply-drop'],
            deployments: ['acropolis', 'dirt-side'],
        };

        expect(rules.errors(draft)).toEqual([
            'Bring 2 different Mission cards.',
            'Dirt Side is a Skirmish layout.',
        ]);
    });
});
