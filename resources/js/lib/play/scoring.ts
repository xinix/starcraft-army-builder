import type { EngagementScale } from '@/types/army';

/**
 * How each mission card scores, from the printed Standard and Skirmish sides
 * (public/cards/scenario). Enemy supply destroyed scores on every mission and is not repeated here.
 */

export type MarkerContext = {
    round: number;
    /** The marker carries the scoring player's own colour, the opponent's, or none. */
    side: 'own' | 'theirs' | 'neutral';
    /** Round the marker was switched on (Supply Drop). */
    activated: number;
    /** The scoring player took it from the opponent this round (Frontlines). */
    taken: boolean;
    sabotage: number;
};

/** Something the players count themselves, per player. */
export type MissionTally = {
    you: string;
    opponent: string;
    worth: number;
    /** Only counted when the last round is scored. */
    finalRound?: boolean;
};

export type MissionScoring = {
    /** VP for controlling a marker at the end of this round. */
    marker: (context: MarkerContext) => number;
    tally?: MissionTally;
    /** Markers start off and one of `pool` is switched on in each round from `from`. */
    activation?: {
        from: number;
        pool: number[];
        /** Marker that always comes on in a round, e.g. { 5: 5 }. */
        fixed: Record<number, number>;
    };
    sabotage?: boolean;
    /** "Control" on this card means having claimed the marker. */
    claims?: {
        /** VP at the end for each marker of your colour that the enemy has not claimed. */
        unclaimed: number;
    };
    note?: string;
};

const fromRoundTwo =
    (worth: MissionScoring['marker']): MissionScoring['marker'] =>
    (context) =>
        context.round < 2 ? 0 : worth(context);

function supplyDrop(scale: EngagementScale): MissionScoring {
    return {
        marker: ({ activated }) => activated,
        activation:
            scale === 'standard'
                ? { from: 1, pool: [1, 2, 3, 4], fixed: { 5: 5 } }
                : { from: 2, pool: [1, 2, 5], fixed: {} },
        note: 'A controlled marker scores the number of the round it came on, then leaves the table.',
    };
}

const artefactHunt = (scale: EngagementScale): MissionScoring => ({
    marker: () => 0,
    tally: {
        you: 'Your claims in your zone',
        opponent: 'Their claims in their zone',
        worth: scale === 'standard' ? 4 : 3,
        finalRound: true,
    },
    claims: { unclaimed: scale === 'standard' ? 2 : 1 },
    note: 'Markers score once, at the end of the last round.',
});

const MISSIONS: Record<string, (scale: EngagementScale) => MissionScoring> = {
    'supply-drop': supplyDrop,
    gather: () => ({
        marker: fromRoundTwo(({ side }) => (side === 'theirs' ? 2 : 0)),
        tally: {
            you: 'Your Gather actions',
            opponent: 'Their Gather actions',
            worth: 1,
        },
    }),
    'hold-position': () => ({
        marker: fromRoundTwo(({ side }) => (side === 'theirs' ? 2 : 1)),
    }),
    frontlines: () => ({
        marker: fromRoundTwo(({ taken }) => (taken ? 3 : 1)),
        note: 'A marker taken from the other player this round scores 2 extra.',
    }),
    divide: () => ({
        marker: ({ side }) => (side === 'neutral' ? 2 : 0),
        tally: {
            you: 'Quarters you lead',
            opponent: 'Quarters they lead',
            worth: 1,
        },
        note: 'A unit that controls a marker counts 1 supply extra in its quarter.',
    }),
    artefact: artefactHunt,
    'fire-sky': () => ({
        marker: fromRoundTwo(({ side, sabotage }) =>
            side === 'own' ? 0 : sabotage,
        ),
        sabotage: true,
    }),
    'media-blitz': () => ({
        marker: fromRoundTwo(({ round, side }) =>
            round < 4
                ? { own: 1, theirs: 2, neutral: 3 }[side]
                : { own: 0, theirs: 1, neutral: 2 }[side],
        ),
    }),
};

export const hasScoring = (mission: string): boolean => mission in MISSIONS;

export function missionScoring(
    mission: string,
    scale: EngagementScale,
): MissionScoring {
    return MISSIONS[mission]?.(scale) ?? { marker: () => 0 };
}

/** Skirmish deployments carry markers 1, 2 and 5; Standard ones all five. */
export const markerNumbers = (scale: EngagementScale): number[] =>
    scale === 'standard' ? [1, 2, 3, 4, 5] : [1, 2, 5];
