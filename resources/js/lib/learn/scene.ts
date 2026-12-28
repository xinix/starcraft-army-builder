/**
 * The example battle of the tutorial as plain data: a 36 × 36 inch Skirmish table seen from
 * above. Every position is the centre of a model's base in inches, measured from the player's
 * own left corner (y grows towards the opponent). learn.test.ts checks each move against the
 * rules, so change a position and the test tells you when the example is no longer legal.
 */
export type Point = readonly [x: number, y: number];

export const TABLE = 36;
/** Units arriving from Reserves can't end inside this strip of the opponent's edge. */
export const ZONE = 6;

const MM = 1 / 25.4;

export type UnitKey =
    | 'marines'
    | 'marauders'
    | 'medics'
    | 'zerglings'
    | 'roaches'
    | 'queen';

export type SceneUnit = {
    slug: string;
    name: string;
    side: 'you' | 'opponent';
    /** Radius of one base in inches. */
    base: number;
    models: number;
};

export const UNITS: Record<UnitKey, SceneUnit> = {
    marines: {
        slug: 'marine',
        name: 'Marines',
        side: 'you',
        base: 16 * MM,
        models: 6,
    },
    marauders: {
        slug: 'marauder',
        name: 'Marauders',
        side: 'you',
        base: 25 * MM,
        models: 2,
    },
    medics: {
        slug: 'medic',
        name: 'Medics',
        side: 'you',
        base: 16 * MM,
        models: 3,
    },
    zerglings: {
        slug: 'zergling',
        name: 'Zerglings',
        side: 'opponent',
        base: 16 * MM,
        models: 12,
    },
    roaches: {
        slug: 'roach',
        name: 'Roaches',
        side: 'opponent',
        base: 25 * MM,
        models: 3,
    },
    queen: {
        slug: 'queen',
        name: 'Queen',
        side: 'opponent',
        base: 40 * MM,
        models: 1,
    },
};

export const UNIT_KEYS = Object.keys(UNITS) as UnitKey[];

/** Mission markers of the Abandoned Camp deployment, colours as printed. */
export const MARKERS: { number: number; at: Point; colour: string }[] = [
    { number: 1, at: [6, 18], colour: '#ff6b5e' },
    { number: 5, at: [18, 18], colour: '#4fdc84' },
    { number: 2, at: [30, 18], colour: '#5ab4ff' },
];

export type Terrain = {
    kind: 'ruin' | 'grass';
    x: number;
    y: number;
    w: number;
    h: number;
};

/** All of it Size 2. x and y are the lower left corner. */
export const TERRAIN: Terrain[] = [
    { kind: 'ruin', x: 5, y: 23.6, w: 7.5, h: 1.2 },
    { kind: 'ruin', x: 28, y: 22, w: 1.2, h: 6 },
    { kind: 'ruin', x: 3.5, y: 10, w: 1.2, h: 5.5 },
    { kind: 'ruin', x: 27.5, y: 11, w: 6, h: 1.2 },
    { kind: 'grass', x: 10, y: 13.5, w: 3.4, h: 3 },
    { kind: 'grass', x: 12.4, y: 22.5, w: 3.4, h: 3 },
];

/** Twelve models around a leader, tight enough for any coherency. */
const swarm = ([x, y]: Point): Point[] =>
    (
        [
            [0, 0],
            [-1.4, 0],
            [1.4, 0],
            [-2.8, 0],
            [2.8, 0],
            [-0.7, 1.25],
            [0.7, 1.25],
            [-2.1, 1.25],
            [2.1, 1.25],
            [0, 2.5],
            [-1.4, 2.5],
            [1.4, 2.5],
        ] as const
    ).map(([dx, dy]) => [x + dx, y + dy]);

/**
 * Where every unit stands, move by move. The first model of a list is the one that led the
 * move (the Leading Model). Models keep their place in the list, except when noted.
 */
export const SPOTS = {
    marinesDeployed: [
        [17.5, 3.37],
        [16.9, 6.3],
        [18.3, 6.25],
        [19.6, 5.5],
        [15.6, 5.6],
        [17.6, 4.9],
    ],
    maraudersDeployed: [
        [22, 3],
        [23.15, 5.65],
    ],
    /** The second model leads this extra 2" move, so it is the model at [23.15, 5.65] that moves. */
    maraudersForward: [
        [23, 9.2],
        [21.9, 7.2],
    ],
    /** Close Ranks: the model that was not in base contact steps up. */
    maraudersClosed: [
        [23, 9.2],
        [20.9, 8.08],
    ],
    medicsDeployed: [
        [14.3, 3.35],
        [12.9, 3.35],
        [13.6, 4.6],
    ],
    medicsRun: [
        [13.7, 7.3],
        [12.4, 7.9],
        [14, 8.65],
    ],
    roachesAmbush: [
        [22.5, 19],
        [20, 19],
        [25, 19],
    ],
    roachesCharged: [
        [22.95, 11.18],
        [21.2, 10.04],
        [24.8, 10.04],
    ],
    /** The defender removed the model on the right. */
    roachesTwoLeft: [
        [22.95, 11.18],
        [21.2, 10.04],
    ],
    zerglingsDeployed: swarm([10, 32.63]),
    zerglingsRun: swarm([8.1, 29.2]),
    queenDeployed: [[18, 33.58]],
    queenRun: [[18.4, 29.65]],
    /** Marker control example, later in the game. */
    marinesOnMarker: [
        [17.5, 14.9],
        [16.2, 15.4],
        [18.8, 15.2],
        [15.6, 14.2],
        [18.3, 13.9],
        [16.8, 13.7],
    ],
    medicsOnMarker: [
        [20.5, 16.4],
        [21.6, 15.6],
        [20.4, 14.9],
    ],
    queenOnMarker: [[18.2, 21.6]],
} satisfies Record<string, Point[]>;

export type Formation = Partial<Record<UnitKey, Point[]>>;

/** The table after each moment of the example. */
export const TABLES = {
    empty: {},
    marinesIn: { marines: SPOTS.marinesDeployed },
    ambush: { marines: SPOTS.marinesDeployed, roaches: SPOTS.roachesAmbush },
    maraudersIn: {
        marines: SPOTS.marinesDeployed,
        roaches: SPOTS.roachesAmbush,
        marauders: SPOTS.maraudersForward,
    },
    allIn: {
        marines: SPOTS.marinesDeployed,
        marauders: SPOTS.maraudersForward,
        medics: SPOTS.medicsDeployed,
        roaches: SPOTS.roachesAmbush,
        zerglings: SPOTS.zerglingsDeployed,
        queen: SPOTS.queenDeployed,
    },
    charged: {
        marines: SPOTS.marinesDeployed,
        marauders: SPOTS.maraudersForward,
        medics: SPOTS.medicsDeployed,
        roaches: SPOTS.roachesCharged,
        zerglings: SPOTS.zerglingsDeployed,
        queen: SPOTS.queenDeployed,
    },
    roachDown: {
        marines: SPOTS.marinesDeployed,
        marauders: SPOTS.maraudersForward,
        medics: SPOTS.medicsDeployed,
        roaches: SPOTS.roachesTwoLeft,
        zerglings: SPOTS.zerglingsDeployed,
        queen: SPOTS.queenDeployed,
    },
    afterRuns: {
        marines: SPOTS.marinesDeployed,
        marauders: SPOTS.maraudersForward,
        medics: SPOTS.medicsRun,
        roaches: SPOTS.roachesTwoLeft,
        zerglings: SPOTS.zerglingsRun,
        queen: SPOTS.queenRun,
    },
    closedRanks: {
        marines: SPOTS.marinesDeployed,
        marauders: SPOTS.maraudersClosed,
        medics: SPOTS.medicsRun,
        roaches: SPOTS.roachesTwoLeft,
        zerglings: SPOTS.zerglingsRun,
        queen: SPOTS.queenRun,
    },
    markerExample: {
        marines: SPOTS.marinesOnMarker,
        medics: SPOTS.medicsOnMarker,
        queen: SPOTS.queenOnMarker,
    },
} satisfies Record<string, Formation>;

export type TableKey = keyof typeof TABLES;

/** Part of the table to show: centre and width in inches. */
export type View = { x: number; y: number; size: number };

export const WHOLE_TABLE: View = { x: 18, y: 18, size: TABLE + 2 };

/** Explanations drawn over the table. */
export type Overlay =
    | { kind: 'circle'; at: Point; r: number; label?: string; tone?: Tone }
    | {
          kind: 'line';
          from: Point;
          to: Point;
          label?: string;
          /** Which side of the line the label is on; on the line itself without it. */
          labelSide?: 'left' | 'right';
          tone?: Tone;
      }
    | { kind: 'leader'; unit: UnitKey; model: number };

export type Tone = 'good' | 'bad' | 'info';

export const distance = (a: Point, b: Point): number =>
    Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Distance between two models, from base edge to base edge. */
export const gap = (a: Point, unitA: UnitKey, b: Point, unitB: UnitKey) =>
    distance(a, b) - UNITS[unitA].base - UNITS[unitB].base;
