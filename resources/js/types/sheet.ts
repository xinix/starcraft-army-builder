import type {
    ArmySlot,
    CardCategory,
    EngagementScale,
    Race,
} from '@/types/army';

/** The order phases appear in on a stat card. */
export const PHASES = ['Any', 'Movement', 'Assault', 'Combat'] as const;
export type Phase = (typeof PHASES)[number];

export type Weapon = {
    name: string;
    /** Second profile line, e.g. "Machine Gun" under "Underbelly". */
    mode: string | null;
    range: string;
    target: string;
    roa: string;
    hit: string;
    surge: string;
    surge_dice: string;
    damage: string;
    keywords: string | null;
};

export type Ability = {
    name: string;
    type: 'Passive' | 'Active' | 'Reaction' | null;
    /** Resource cost, e.g. "1 CP", "2 BM", "1 PE". */
    cost: string | null;
    text: string;
};

export type PhaseProfile = {
    phase: Phase;
    weapons: Weapon[];
    abilities: Ability[];
};

export type UnitStats = {
    speed?: string;
    armour?: string;
    evade?: string;
    shield?: string;
    hit_points?: string;
    size?: string;
};

/** A unit or token stat card, as printed on the Archon card sheets. */
export type StatProfile = {
    stats: UnitStats;
    combat_tags: string[];
    role: string | null;
    base: string | null;
    /** Supply per number of models, as printed: [up to this many models, supply value]. */
    supply_brackets: [models: number, supply: number][];
    phases: PhaseProfile[];
    source: string;
    version: string | null;
};

export type TokenProfile = StatProfile & {
    slug: string;
    name: string;
    /** The faction, tactical cards or units that put this token on the battlefield. */
    sources: string[];
};

export type UpgradeProfile = {
    phase: Phase;
    weapons: (Weapon & { replaces: string | null })[];
    abilities: Ability[];
};

export type SheetUpgrade = {
    name: string;
    cost: number;
    is_specialist: boolean;
    replaces: string | null;
    profile: UpgradeProfile | null;
};

export type SheetUnit = {
    slug: string;
    name: string;
    army_slot: ArmySlot;
    is_unique: boolean;
    models: number;
    supply: number;
    base_cost: number;
    mineral_cost: number;
    upgrades: SheetUpgrade[];
    profile: (StatProfile & { tokens: StatProfile[] | null }) | null;
};

export type ArmySheet = {
    name: string;
    /** Empty when a guest prints an unsaved army. */
    author: string;
    updated_at: string | null;
    faction: { name: string; race: Race; abbreviation: string };
    scale: EngagementScale;
    minerals: { used: number; limit: number };
    gas: { used: number; limit: number };
    is_valid: boolean;
    share_url: string | null;
    qr_url: string | null;
    tactical_cards: {
        name: string;
        category: CardCategory;
        gas_cost: number;
        is_unique: boolean;
    }[];
    units: SheetUnit[];
    missions: { name: string; note: string | null }[];
    deployments: { name: string; markers: number }[];
    tokens: TokenProfile[];
};
