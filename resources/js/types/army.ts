export type Race = 'terran' | 'zerg' | 'protoss';
export type ArmySlot = 'core' | 'elite' | 'support' | 'air' | 'hero';
export type EngagementScale = 'skirmish' | 'standard';
export type CardCategory = 'tactical' | 'creep' | 'virus';
export type BuilderStep = 'faction' | 'buildings' | 'recruit' | 'scenario';

export const ARMY_SLOTS: ArmySlot[] = [
    'core',
    'elite',
    'support',
    'air',
    'hero',
];
export const RACES: Race[] = ['terran', 'zerg', 'protoss'];

export type SlotCounts = Record<ArmySlot, number>;

export type ScaleInfo = {
    name: string;
    minerals: number;
    gas: number;
    battlefield: [number, number];
};

export type AbilityType = 'Active' | 'Passive' | 'Reaction';

/** A special ability as printed on a card: phase label, name, type badge, resource cost and rules text. */
export type CardAbility = {
    /** Movement, Assault, Combat or Any; null when the card gives none. */
    phase: string | null;
    name: string;
    type: AbilityType | null;
    /** Resource cost, e.g. "1 CP", "2 BM", "1 PE". */
    cost: string | null;
    text: string;
};

export type Faction = {
    slug: string;
    name: string;
    race: Race;
    abbreviation: string;
    tags: string[];
    slots: SlotCounts;
    required_card: { category: CardCategory; count: number } | null;
    /** Units of another faction this card lets in by combat tag (Stukov's Forces: Ashes of the UED). */
    allied_units: AlliedUnits | null;
    abilities: CardAbility[];
};

export type AlliedUnits = {
    faction_tag: string;
    combat_tags: string[];
    gains_combat_tag: string | null;
};

export type TacticalCard = {
    slug: string;
    name: string;
    race: Race;
    abbreviation: string;
    category: CardCategory;
    gas_cost: number;
    is_unique: boolean;
    tags: string[];
    slots: SlotCounts;
    abilities: CardAbility[];
};

export type UnitComposition = {
    id: number;
    models: number;
    supply: number;
    mineral_cost: number;
};

export type UnitUpgrade = {
    id: number;
    name: string;
    is_specialist: boolean;
    replaces: string | null;
    costs: number[];
    /** Abilities this upgrade adds to the unit's card. */
    abilities: CardAbility[];
};

export type Unit = {
    slug: string;
    name: string;
    race: Race;
    abbreviation: string;
    army_slot: ArmySlot;
    is_unique: boolean;
    tags: string[];
    combat_tags: string[];
    /** The unit's own abilities, from its stat card. */
    abilities: CardAbility[];
    compositions: UnitComposition[];
    upgrades: UnitUpgrade[];
};

export type MissionSide = {
    starting_supply: number;
    supply_per_round: number;
    game_length: number;
    instant_win_lead: number | null;
    markers_start: 'activated' | 'deactivated';
};

export type Mission = {
    slug: string;
    name: string;
    abbreviation: string;
    note: string | null;
    sides: Partial<Record<EngagementScale, MissionSide>>;
};

export type Deployment = {
    slug: string;
    name: string;
    abbreviation: string;
    scale: EngagementScale;
    markers: number;
};

export type Catalog = {
    scales: Record<EngagementScale, ScaleInfo>;
    factions: Faction[];
    tactical_cards: TacticalCard[];
    units: Unit[];
    missions: Mission[];
    deployments: Deployment[];
    presets: PresetArmy[];
};

/**
 * A ready-made army, e.g. an example army from the rulebook. Units name their composition
 * by model count and their upgrades by name, so the file doesn't depend on database ids.
 */
export type PresetArmy = {
    slug: string;
    name: string;
    source: string;
    faction: string;
    scale: EngagementScale;
    tactical_cards: string[];
    units: { unit: string; models: number; upgrades: string[] }[];
    missions: string[];
    deployments: string[];
};

/** A recruited unit as the builder sends it to the server. */
export type DraftUnit = {
    unit: string;
    composition: number;
    upgrades: number[];
};

/** The army list in the shape the server stores and validates. */
export type ArmyDraft = {
    name: string;
    faction: string;
    scale: EngagementScale;
    tactical_cards: string[];
    units: DraftUnit[];
    missions: string[];
    deployments: string[];
};

export type SavedArmyList = ArmyDraft & { id: number };

export type ArmyListSummary = {
    id: number;
    name: string;
    faction: { name: string; race: Race; abbreviation: string };
    scale: EngagementScale;
    minerals: { used: number; limit: number };
    gas: { used: number; limit: number };
    unit_count: number;
    is_valid: boolean;
    updated_at: string | null;
    share_url: string | null;
    qr_url: string | null;
};

/** Extra data on the public page of a shared list. */
export type SharedInfo = {
    author: string;
    updated_at: string | null;
    url: string;
    qr_url: string;
    print_url: string;
    play_url: string;
    /** The visitor is looking at their own army. */
    is_own: boolean;
    is_valid: boolean;
};
