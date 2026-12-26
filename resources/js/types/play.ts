import type {
    CardAbility,
    CardCategory,
    EngagementScale,
    Race,
} from '@/types/army';
import type { SheetUnit, TokenProfile } from '@/types/sheet';

/** An army as play mode keeps it on the device: everything a game needs, so no page load depends on the server. */
export type PlayArmy = {
    /** Stable name for this army on the device; a saved list keeps it between visits. */
    key: string;
    name: string;
    scale: EngagementScale;
    faction: {
        slug: string;
        name: string;
        race: Race;
        abbreviation: string;
        abilities: CardAbility[];
    };
    tactical_cards: PlayTacticalCard[];
    units: SheetUnit[];
    tokens: TokenProfile[];
    /** Slugs of the missions and deployments the player brings. */
    missions: string[];
    deployments: string[];
};

export type PlayTacticalCard = {
    slug: string;
    name: string;
    abbreviation: string;
    category: CardCategory;
    abilities: CardAbility[];
};
