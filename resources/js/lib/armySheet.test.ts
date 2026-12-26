import { describe, expect, it } from 'vite-plus/test';
import profiles from '../../../database/data/unit_profiles.json';
import units from '../../../database/data/units.json';
import { statCard, statCards, tokenCard } from '@/lib/armySheet';
import type { SheetUnit, StatProfile, UpgradeProfile } from '@/types/sheet';

type ProfileData = Record<
    string,
    StatProfile & { upgrades: Record<string, UpgradeProfile> }
>;

const data = profiles.units as unknown as ProfileData;

/** A unit as the sheet endpoint sends it, built from the seed data. */
function fielded(slug: string, upgrades: string[] = []): SheetUnit {
    const unit = units.find((u) => u.slug === slug)!;
    const { upgrades: upgradeProfiles, ...profile } = data[slug];

    return {
        slug,
        name: unit.name,
        army_slot: unit.army_slot as SheetUnit['army_slot'],
        is_unique: unit.is_unique,
        models: unit.compositions[0].models,
        supply: unit.compositions[0].supply,
        base_cost: unit.compositions[0].mineral_cost,
        mineral_cost: unit.compositions[0].mineral_cost,
        upgrades: upgrades.map((name) => {
            const upgrade = unit.upgrades.find((u) => u.name === name)!;

            return {
                name,
                cost: upgrade.costs[0],
                is_specialist: upgrade.is_specialist,
                replaces: upgrade.replaces,
                profile: upgradeProfiles[name],
            };
        }),
        profile: { ...profile, tokens: null },
    };
}

const weapons = (unit: SheetUnit) =>
    statCard(unit)!.phases.flatMap((phase) =>
        phase.weapons.map((weapon) => weapon.name),
    );

describe('stat cards', () => {
    it('shows the unit card as printed when nothing is upgraded', () => {
        const card = statCard(fielded('marine'))!;

        expect(card.stats).toMatchObject({ speed: '4/7', armour: '5+' });
        expect(card.phases.map((phase) => phase.phase)).toEqual([
            'Movement',
            'Assault',
            'Combat',
        ]);
        expect(weapons(fielded('marine'))).toEqual(['C-14 Rifle', 'Strike']);
    });

    it('swaps a weapon that an upgrade replaces for the whole unit', () => {
        expect(weapons(fielded('marine', ['Bayonet']))).toEqual([
            'C-14 Rifle',
            'Bayonet',
        ]);
    });

    it('keeps the original weapon next to a specialist weapon', () => {
        const card = statCard(fielded('marine', ['AGG-12']))!;
        const assault = card.phases.find((phase) => phase.phase === 'Assault')!;

        expect(assault.weapons.map((weapon) => weapon.name)).toEqual([
            'C-14 Rifle',
            'AGG-12',
        ]);
        expect(assault.weapons[1]).toMatchObject({
            upgrade: 'AGG-12',
            replaces: 'C-14 Rifle',
        });
    });

    it('adds upgrade abilities to their phase, marked as upgrades', () => {
        const card = statCard(fielded('marine', ['Combat Shield']))!;
        const movement = card.phases.find(
            (phase) => phase.phase === 'Movement',
        )!;

        expect(movement.abilities.at(-1)).toMatchObject({
            name: 'Combat Shield',
            upgrade: 'Combat Shield',
        });
    });

    it('prints identical units once, with a count', () => {
        const cards = statCards([
            fielded('marine', ['AGG-12', 'Bayonet']),
            fielded('marine', ['Bayonet', 'AGG-12']),
            fielded('marine'),
        ]);

        expect(cards.map((card) => card.copies)).toEqual([2, 1]);
    });

    it('has a stat card for every unit and upgrade in the catalog', () => {
        for (const unit of units) {
            const card = statCard(
                fielded(
                    unit.slug,
                    unit.upgrades.map((u) => u.name),
                ),
            );

            expect(card, unit.slug).not.toBeNull();
            expect(card!.stats.armour, unit.slug).toBeTruthy();
            expect(
                card!.phases.some((phase) => phase.weapons.length),
                unit.slug,
            ).toBe(true);
        }
    });

    it('builds token cards', () => {
        const card = tokenCard(
            profiles.tokens.scarab as unknown as StatProfile & { name: string },
        );

        expect(card.name).toBe('Scarab');
        expect(card.phases.length).toBeGreaterThan(0);
    });
});
