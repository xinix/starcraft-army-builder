import { describe, expect, it } from 'vite-plus/test';
import deployments from '../../../database/data/deployments.json';
import factions from '../../../database/data/factions.json';
import missions from '../../../database/data/missions.json';
import tacticalCards from '../../../database/data/tactical_cards.json';
import units from '../../../database/data/units.json';
import { createArmyRules } from '@/lib/armyRules';
import { ARMY_SLOTS } from '@/types/army';
import type { ArmyDraft, Catalog, DraftUnit, SlotCounts } from '@/types/army';

/** Build the catalog the way the server does, with ids for compositions and upgrades. */
function catalog(): Catalog {
    let id = 0;
    const slots = (s: Partial<SlotCounts>): SlotCounts =>
        Object.fromEntries(ARMY_SLOTS.map((k) => [k, s[k] ?? 0])) as SlotCounts;

    return {
        scales: {
            skirmish: {
                name: 'Skirmish',
                minerals: 1000,
                gas: 100,
                battlefield: [36, 36],
            },
            standard: {
                name: 'Standard',
                minerals: 2000,
                gas: 200,
                battlefield: [54, 36],
            },
        },
        factions: factions.map((f) => ({
            ...f,
            slots: slots(f.slots),
            required_card: f.required_card_category
                ? {
                      category: f.required_card_category,
                      count: f.required_card_count!,
                  }
                : null,
        })) as Catalog['factions'],
        tactical_cards: tacticalCards.map((c) => ({
            ...c,
            slots: slots(c.slots),
        })) as Catalog['tactical_cards'],
        units: units.map((u) => ({
            ...u,
            compositions: u.compositions.map((c) => ({ ...c, id: ++id })),
            upgrades: u.upgrades.map((g) => ({ ...g, id: ++id })),
        })) as Catalog['units'],
        missions: missions as Catalog['missions'],
        deployments: deployments as Catalog['deployments'],
    };
}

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
