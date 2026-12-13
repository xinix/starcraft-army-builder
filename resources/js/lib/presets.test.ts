import { describe, expect, it } from 'vite-plus/test';
import { createArmyRules } from '@/lib/armyRules';
import { presetDraft } from '@/lib/presets';
import { catalog } from '@/lib/testCatalog';

const data = catalog();
const rules = createArmyRules(data);

describe('preset armies', () => {
    it('has the six example armies from the rulebook', () => {
        expect(data.presets.map((preset) => preset.name)).toEqual([
            'Terran Starter',
            'Terran Founders Edition Starter',
            'Zerg Starter',
            'Zerg Founders Edition Starter',
            'Protoss Starter',
            'Protoss Founders Edition Starter',
        ]);
    });

    it('resolves every unit, model count and upgrade against the catalog', () => {
        for (const preset of data.presets) {
            const draft = presetDraft(preset, data);

            expect(draft.units, preset.slug).toHaveLength(preset.units.length);

            draft.units.forEach((entry, i) => {
                expect(entry.upgrades, `${preset.slug} unit ${i}`).toHaveLength(
                    preset.units[i].upgrades.length,
                );
            });
            expect(rules.factions.has(draft.faction), preset.slug).toBe(true);
            expect(
                draft.tactical_cards.every((slug) => rules.cards.has(slug)),
                preset.slug,
            ).toBe(true);
            expect(
                draft.missions.every((slug) => rules.missions.has(slug)),
                preset.slug,
            ).toBe(true);
            expect(
                draft.deployments.every((slug) => rules.deployments.has(slug)),
                preset.slug,
            ).toBe(true);
        }
    });

    it('only breaks the mineral limit, and only where the cost table raised prices', () => {
        const problems = Object.fromEntries(
            data.presets.map((preset) => [
                preset.slug,
                rules.errors(presetDraft(preset, data)),
            ]),
        );

        // The rulebook lists were built at older prices; at Cost Table 11.2026 three run over 1000.
        for (const slug of [
            'terran-starter',
            'terran-founders',
            'protoss-founders',
        ]) {
            expect(problems[slug].length, slug).toBe(1);
            expect(problems[slug][0], slug).toMatch(/mineral/i);
        }

        for (const slug of [
            'zerg-starter',
            'zerg-founders',
            'protoss-starter',
        ]) {
            expect(problems[slug], slug).toEqual([]);
        }
    });
});
