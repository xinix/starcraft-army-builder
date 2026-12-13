import deployments from '../../../database/data/deployments.json';
import factions from '../../../database/data/factions.json';
import missions from '../../../database/data/missions.json';
import tacticalCards from '../../../database/data/tactical_cards.json';
import presets from '../../../database/data/preset_armies.json';
import unitProfiles from '../../../database/data/unit_profiles.json';
import units from '../../../database/data/units.json';
import { ARMY_SLOTS } from '@/types/army';
import type { Catalog, PresetArmy, SlotCounts } from '@/types/army';

/** Test helper: the catalog built the way the server does, with ids for compositions and upgrades. */
export function catalog(): Catalog {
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
            allied_units: f.allied_units ?? null,
        })) as Catalog['factions'],
        tactical_cards: tacticalCards.map((c) => ({
            ...c,
            slots: slots(c.slots),
        })) as Catalog['tactical_cards'],
        units: units.map((u) => ({
            ...u,
            combat_tags:
                (
                    unitProfiles.units as Record<
                        string,
                        { combat_tags?: string[] }
                    >
                )[u.slug]?.combat_tags ?? [],
            compositions: u.compositions.map((c) => ({ ...c, id: ++id })),
            upgrades: u.upgrades.map((g) => ({ ...g, id: ++id })),
        })) as Catalog['units'],
        missions: missions as Catalog['missions'],
        deployments: deployments as Catalog['deployments'],
        presets: presets as PresetArmy[],
    };
}
