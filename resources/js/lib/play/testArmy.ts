import factions from '../../../../database/data/factions.json';
import presets from '../../../../database/data/preset_armies.json';
import tacticalCards from '../../../../database/data/tactical_cards.json';
import unitProfiles from '../../../../database/data/unit_profiles.json';
import units from '../../../../database/data/units.json';
import type { EngagementScale } from '@/types/army';
import type { PlayArmy } from '@/types/play';
import type { StatProfile, TokenProfile, UpgradeProfile } from '@/types/sheet';

type UnitPick = { unit: string; models: number; upgrades?: string[] };
type ArmyPick = {
    faction: string;
    scale?: EngagementScale;
    cards?: string[];
    units: UnitPick[];
};

const profiles = unitProfiles as unknown as {
    units: Record<
        string,
        StatProfile & { upgrades: Record<string, UpgradeProfile> }
    >;
    tokens: Record<string, Omit<TokenProfile, 'slug' | 'sources'>>;
    links: Record<
        'units' | 'factions' | 'tactical_cards',
        Record<string, string[]>
    >;
};

/** Test helper: an army as PlayArmyResource sends it, built from the same card data. */
export function testArmy(pick: ArmyPick): PlayArmy {
    const faction = factions.find((f) => f.slug === pick.faction)!;
    const cards = (pick.cards ?? []).map((slug) =>
        tacticalCards.find((c) => c.slug === slug)!,
    );
    const tokens = new Map<string, TokenProfile>();
    const link = (
        group: keyof typeof profiles.links,
        slug: string,
        source: string,
    ) =>
        (profiles.links[group][slug] ?? []).forEach((token) =>
            tokens.set(token, {
                slug: token,
                ...profiles.tokens[token],
                sources: [source],
            }),
        );

    link('factions', faction.slug, faction.name);
    cards.forEach((card) => link('tactical_cards', card.slug, card.name));

    const army = {
        key: 'test',
        name: 'Test army',
        scale: pick.scale ?? 'skirmish',
        faction: {
            slug: faction.slug,
            name: faction.name,
            race: faction.race,
            abbreviation: faction.abbreviation,
            abilities: faction.abilities,
        },
        tactical_cards: cards,
        units: pick.units.map(({ unit: slug, models, upgrades = [] }) => {
            const unit = units.find((u) => u.slug === slug)!;
            const { upgrades: upgradeProfiles, ...profile } =
                profiles.units[slug];
            link('units', slug, unit.name);

            return {
                slug,
                name: unit.name,
                army_slot: unit.army_slot,
                is_unique: unit.is_unique,
                models,
                supply: unit.compositions.find((c) => c.models === models)!
                    .supply,
                base_cost: 0,
                mineral_cost: 0,
                upgrades: upgrades.map((name) => {
                    const upgrade = unit.upgrades.find((u) => u.name === name)!;

                    return {
                        name,
                        cost: 0,
                        is_specialist: upgrade.is_specialist,
                        replaces: upgrade.replaces,
                        profile: upgradeProfiles[name],
                    };
                }),
                profile: { ...profile, tokens: null },
            };
        }),
        tokens: [] as TokenProfile[],
        missions: [],
        deployments: [],
    };
    army.tokens = [...tokens.values()];

    return army as unknown as PlayArmy;
}

/** Every preset army from the rulebook. */
export const presetArmies = (): PlayArmy[] =>
    presets.map((preset) =>
        testArmy({
            faction: preset.faction,
            scale: preset.scale as EngagementScale,
            cards: preset.tactical_cards,
            units: preset.units,
        }),
    );

/** One unit of every kind in the catalog, at its largest size. */
export const allUnits = (): UnitPick[] =>
    units.map((unit) => ({
        unit: unit.slug,
        models: Math.max(...unit.compositions.map((c) => c.models)),
    }));
