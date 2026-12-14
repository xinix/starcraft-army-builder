/**
 * Archon's printed cards, cut from their P2P card sheets by scripts/extract-card-art.py
 * and shown with Archon's permission. Files live in public/cards, named by catalog slug.
 */

const BASE = '/cards';

export type CardFace = {
    label: string;
    src: string;
    width: number;
    height: number;
};

export type CardView = {
    slug: string;
    name: string;
    kind: 'unit' | 'token' | 'tactical' | 'faction' | 'mission' | 'deployment';
    faces: CardFace[];
};

type Token = { slug: string; name: string };

/** Size of the WebP files the extraction script writes. */
const UNIT_FACE = { width: 1280, height: 845 };
const TACTICAL_FACE = { width: 720, height: 1008 };
const DEPLOYMENT_FACE = { width: 960, height: 686 };
const MISSION_FACE = { width: 600, height: 1026 };

/**
 * Deployment cards are double-sided: a Standard layout on one side, a Skirmish
 * layout with another name on the other. Mirrors the script's DEPLOYMENT_PAGES.
 */
export const DEPLOYMENT_PAIRS: [standard: string, skirmish: string][] = [
    ['gauntlet', 'abandoned-camp'],
    ['typhoon', 'agria-valley'],
    ['acropolis', 'dirt-side'],
    ['proving-grounds', 'frontier'],
    ['breach', 'char-plains'],
    ['meeting-engagement', 'green-valleys'],
    ['one-bridge', 'power-lines'],
    ['long-march', 'blood-bath'],
];

/** Token cards that come with a unit, faction or tactical card (mirrors unit_profiles.json links). */
export const TOKENS: Record<string, Token[]> = {
    raven: [{ slug: 'auto-turret', name: 'Auto-Turret' }],
    'nova-stealth': [{ slug: 'holo-decoy', name: 'Holo Decoy' }],
    'nova-assault': [{ slug: 'holo-decoy', name: 'Holo Decoy' }],
    reaver: [
        { slug: 'scarab', name: 'Scarab' },
        { slug: 'solarite-scarab', name: 'Solarite Scarab' },
        { slug: 'phasing-scarab', name: 'Phasing Scarab' },
    ],
    corpser: [{ slug: 'roachling', name: 'Roachling' }],
    khalai: [{ slug: 'pylon', name: 'Pylon' }],
    taldarim: [{ slug: 'taldarim-pylon', name: "Tal'darim Pylon" }],
    'nova-covert': [{ slug: 'sabotage-drone', name: 'Sabotage Drone' }],
    'kerrigans-swarm': [{ slug: 'omega-worm', name: 'Omega Worm' }],
    'stukovs-forces': [
        { slug: 'infested-missile-turret', name: 'Infested Missile Turret' },
    ],
    'orbital-command': [
        { slug: 'point-defense-drone', name: 'Point Defense Drone' },
    ],
};

/** The miniature photo from a unit's stat side, 232 × 300. */
export const unitPortrait = (slug: string): string =>
    `${BASE}/portraits/${slug}.webp`;

/** The illustration from a tactical or faction card's art side, 400 wide. */
export const cardThumb = (slug: string): string =>
    `${BASE}/thumbs/${slug}.webp`;

function unitView(
    slug: string,
    name: string,
    kind: 'unit' | 'token',
): CardView {
    return {
        slug,
        name,
        kind,
        faces: [
            {
                label: 'Stats',
                src: `${BASE}/units/${slug}-front.webp`,
                ...UNIT_FACE,
            },
            {
                label: 'Upgrades',
                src: `${BASE}/units/${slug}-back.webp`,
                ...UNIT_FACE,
            },
        ],
    };
}

function tacticalView(
    slug: string,
    name: string,
    kind: 'tactical' | 'faction',
): CardView {
    return {
        slug,
        name,
        kind,
        faces: [
            {
                label: 'Front',
                src: `${BASE}/tactical/${slug}-front.webp`,
                ...TACTICAL_FACE,
            },
            {
                label: 'Rules',
                src: `${BASE}/tactical/${slug}-back.webp`,
                ...TACTICAL_FACE,
            },
        ],
    };
}

const withTokens = (main: CardView): CardView[] => [
    main,
    ...(TOKENS[main.slug] ?? []).map((t) => unitView(t.slug, t.name, 'token')),
];

/** A unit's card followed by the token cards it brings. */
export const unitCards = (unit: { slug: string; name: string }): CardView[] =>
    withTokens(unitView(unit.slug, unit.name, 'unit'));

/** A tactical or faction card followed by the token cards it brings. */
export const tacticalCards = (
    card: { slug: string; name: string },
    kind: 'tactical' | 'faction' = 'tactical',
): CardView[] => withTokens(tacticalView(card.slug, card.name, kind));

/** The printed side of a deployment card: its name, table size and map layout, 960 × 686. */
export const deploymentFace = (slug: string): CardFace => ({
    label: 'Layout',
    src: `${BASE}/scenario/${slug}.webp`,
    ...DEPLOYMENT_FACE,
});

/** The battlefield alone from a deployment card, without banner and labels: 720 wide, about 400 high. */
export const deploymentMap = (slug: string): string =>
    `${BASE}/scenario/${slug}-map.webp`;

/** One side of a mission card, 600 × 1026. */
export const missionFace = (
    slug: string,
    scale: 'standard' | 'skirmish',
): CardFace => ({
    label: scale === 'standard' ? 'Standard' : 'Skirmish',
    src: `${BASE}/scenario/${slug}-${scale}.webp`,
    ...MISSION_FACE,
});

/** A mission card, the side for the chosen engagement scale first. */
export const missionCards = (
    mission: { slug: string; name: string },
    scale: 'standard' | 'skirmish' = 'standard',
): CardView[] => [
    {
        slug: mission.slug,
        name: mission.name,
        kind: 'mission',
        faces: (scale === 'standard'
            ? (['standard', 'skirmish'] as const)
            : (['skirmish', 'standard'] as const)
        ).map((side) => missionFace(mission.slug, side)),
    },
];

/** A deployment layout, then the layout on the other side of the same card. */
export const deploymentCards = (
    deployment: { slug: string; name: string },
    names: Record<string, string> = {},
): CardView[] => {
    const pair = DEPLOYMENT_PAIRS.find((p) => p.includes(deployment.slug));
    const other = pair?.find((slug) => slug !== deployment.slug);

    return [
        {
            slug: deployment.slug,
            name: deployment.name,
            kind: 'deployment',
            faces: [
                { ...deploymentFace(deployment.slug), label: deployment.name },
                ...(other
                    ? [
                          {
                              ...deploymentFace(other),
                              label: `Other side · ${names[other] ?? other}`,
                          },
                      ]
                    : []),
            ],
        },
    ];
};
