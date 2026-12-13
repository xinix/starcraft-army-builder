import type { ArmyDraft, Catalog, PresetArmy } from '@/types/army';

/**
 * Turn a preset into a builder draft: model counts become composition ids and upgrade
 * names become upgrade ids. Anything the catalog doesn't know is left out.
 */
export function presetDraft(preset: PresetArmy, catalog: Catalog): ArmyDraft {
    const units = new Map(catalog.units.map((unit) => [unit.slug, unit]));

    return {
        name: preset.name,
        faction: preset.faction,
        scale: preset.scale,
        tactical_cards: [...preset.tactical_cards],
        units: preset.units.flatMap((entry) => {
            const unit = units.get(entry.unit);
            const composition = unit?.compositions.find(
                (c) => c.models === entry.models,
            );

            if (!unit || !composition) {
                return [];
            }

            return [
                {
                    unit: unit.slug,
                    composition: composition.id,
                    upgrades: unit.upgrades
                        .filter((upgrade) =>
                            entry.upgrades.includes(upgrade.name),
                        )
                        .map((upgrade) => upgrade.id),
                },
            ];
        }),
        missions: [...preset.missions],
        deployments: [...preset.deployments],
    };
}
