import { costAmount } from '@/lib/play/roster';
import type { PlayCard, PlayUnit, Roster } from '@/lib/play/roster';
import { markerNumbers, missionScoring } from '@/lib/play/scoring';
import type { MarkerContext, MissionScoring } from '@/lib/play/scoring';
import type { CardAbility, EngagementScale, MissionSide } from '@/types/army';

/**
 * The state of one game and the rules that change it. Everything here is plain data and
 * plain functions, so a game can be stored on the device, undone and tested without a page.
 * Functions named after an action change the game they are given; usePlay hands them a copy.
 */

export const GAME_PHASES = [
    'Movement',
    'Assault',
    'Combat',
    'Scoring',
] as const;
export type GamePhase = (typeof GAME_PHASES)[number];

export const MOVEMENT = 0;
export const COMBAT = 2;
export const SCORING = 3;

/** VP for the player who is left when the other has no models and no reserves (rulebook 8.9.3). */
export const WIPE_OUT_VP = 10;

export type Side = 'you' | 'opponent';

export type UnitState = {
    /** Reserves (or, for a token, not in play yet), on the table, or destroyed. */
    at: 'reserve' | 'table' | 'destroyed';
    models: number;
    /** The unit's damage marker. */
    damage: number;
    /** The model that carries the shield is still there. */
    firstModel: boolean;
    shielded: boolean;
    /** Activated in Movement, Assault and Combat this round. */
    activated: [boolean, boolean, boolean];
    engaged: boolean;
    /** Abilities used this round, and for once-per-game ones ever. */
    used: string[];
    usedOnce: string[];
    /** Supply lost this round: VP for the opponent. */
    supplyLost: number;
};

export type MarkerState = {
    owner: Side | null;
    /** Who controlled it when the round started. */
    before: Side | null;
    /** Supply Drop: the round it came on, 0 while off. */
    activated: number;
    removed: boolean;
    sabotage: number;
};

export type Game = {
    version: 1;
    scale: EngagementScale;
    mission: string;
    deployment: string;
    colour: 'red' | 'blue';
    first: Side | 'roll-off';
    round: number;
    phase: number;
    units: Record<string, UnitState>;
    exhausted: string[];
    /** Card abilities that don't exhaust the card, used this round. */
    cardUsed: string[];
    cardUsedOnce: string[];
    markers: Record<number, MarkerState>;
    counts: {
        enemySupply: number;
        /** Correction on the supply counted from your own losses. */
        ownSupply: number;
        you: number;
        opponent: number;
        enemyWiped: boolean;
    };
    points: Record<Side, number>;
    history: Record<Side, number>[];
    result: { winner: Side | null; reason: string } | null;
};

export type GameSetup = Pick<
    Game,
    'scale' | 'mission' | 'deployment' | 'colour'
> & { first: Side };

/** The parts of a game that don't change: the army and the chosen side of the mission card. */
export type Table = { roster: Roster; side: MissionSide };

const freshUnit = (unit: PlayUnit): UnitState => ({
    at: 'reserve',
    models: unit.models,
    damage: 0,
    firstModel: true,
    shielded: unit.shield > 0,
    activated: [false, false, false],
    engaged: false,
    used: [],
    usedOnce: [],
    supplyLost: 0,
});

export function newGame(setup: GameSetup, roster: Roster): Game {
    const game: Game = {
        version: 1,
        ...setup,
        round: 1,
        phase: MOVEMENT,
        units: Object.fromEntries(
            roster.units.map((unit) => [unit.id, freshUnit(unit)]),
        ),
        exhausted: [],
        cardUsed: [],
        cardUsedOnce: [],
        markers: Object.fromEntries(
            markerNumbers(setup.scale).map((marker) => [
                marker,
                {
                    owner: null,
                    before: null,
                    activated: 0,
                    removed: false,
                    sabotage: 1,
                },
            ]),
        ),
        counts: noCounts(),
        points: { you: 0, opponent: 0 },
        history: [],
        result: null,
    };

    activateFixedMarker(game);

    return game;
}

const noCounts = (): Game['counts'] => ({
    enemySupply: 0,
    ownSupply: 0,
    you: 0,
    opponent: 0,
    enemyWiped: false,
});

export const scoringOf = (game: Game): MissionScoring =>
    missionScoring(game.mission, game.scale);

export const isFinalRound = (game: Game, { side }: Table): boolean =>
    game.round >= side.game_length;

// ── Supply ──────────────────────────────────────────────────────────────

export function supplyFor(unit: PlayUnit, models: number): number {
    if (models <= 0) {
        return 0;
    }

    return (unit.brackets.find(([upTo]) => models <= upTo) ??
        unit.brackets.at(-1))![1];
}

export const currentSupply = (unit: PlayUnit, state: UnitState): number =>
    supplyFor(unit, state.models);

/** The next lower bracket: supply `supply` once `models` or fewer are left. */
export function nextSupplyDrop(
    unit: PlayUnit,
    state: UnitState,
): { models: number; supply: number } | null {
    const now = currentSupply(unit, state);

    for (let models = state.models - 1; models > 0; models--) {
        const supply = supplyFor(unit, models);

        if (supply < now) {
            return { models, supply };
        }
    }

    return null;
}

/** Supply available this round; null when the final round lifts the limit. */
export const supplyPool = (game: Game, table: Table): number | null =>
    isFinalRound(game, table)
        ? null
        : table.side.starting_supply +
          (game.round - 1) * table.side.supply_per_round;

export const poolSupply = (unit: PlayUnit, state: UnitState): number =>
    unit.outsidePool ? 0 : currentSupply(unit, state);

export const supplyOnTable = (game: Game, { roster }: Table): number =>
    roster.units.reduce(
        (sum, unit) =>
            game.units[unit.id].at === 'table'
                ? sum + poolSupply(unit, game.units[unit.id])
                : sum,
        0,
    );

export function fitsPool(game: Game, table: Table, unit: PlayUnit): boolean {
    const pool = supplyPool(game, table);

    return (
        pool === null ||
        supplyOnTable(game, table) + poolSupply(unit, game.units[unit.id]) <=
            pool
    );
}

// ── Units ───────────────────────────────────────────────────────────────

/** Put a unit on the table. A deployed unit has used its Movement activation; a token arrives fresh and whole. */
export function deploy(game: Game, unit: PlayUnit): void {
    const state = game.units[unit.id];

    if (unit.token) {
        game.units[unit.id] = {
            ...freshUnit(unit),
            at: 'table',
            usedOnce: state.usedOnce,
            supplyLost: state.supplyLost,
        };
    } else {
        state.at = 'table';
    }

    // Deploying is an activation, and a token can't be activated in the phase it arrives.
    if (game.phase < SCORING) {
        game.units[unit.id].activated[game.phase] = true;
    }
}

/** Back to Reserves, or a token off the table. Neither counts as a loss. */
export function takeOff(game: Game, unit: PlayUnit): void {
    game.units[unit.id].at = 'reserve';
    game.units[unit.id].engaged = false;
}

function changeModels(unit: PlayUnit, state: UnitState, models: number): void {
    const before = currentSupply(unit, state);

    state.models = Math.max(0, Math.min(unit.models, models));
    state.supplyLost = Math.max(
        0,
        state.supplyLost + before - currentSupply(unit, state),
    );

    if (state.models < unit.models) {
        state.firstModel = false;
        state.shielded = false;
    }

    if (state.models === 0) {
        state.at = 'destroyed';
        state.damage = 0;
        state.engaged = false;
    } else if (state.at === 'destroyed') {
        state.at = 'table';
    }
}

/** Damage the front model can take; the first one also has the unit's shield. */
export const modelCapacity = (unit: PlayUnit, state: UnitState): number =>
    unit.hitPoints + (state.firstModel ? unit.shield : 0);

function checkShield(unit: PlayUnit, state: UnitState): void {
    if (state.damage > unit.shield) {
        state.shielded = false;
    }
}

/** Damage that removes models; what is left over carries to the next one. */
export function damage(game: Game, unit: PlayUnit, amount: number): void {
    const state = game.units[unit.id];

    if (state.models === 0) {
        return;
    }

    let total = state.damage + amount;
    let models = state.models;
    let capacity = modelCapacity(unit, state);

    while (models > 0 && total >= capacity) {
        total -= capacity;
        models--;
        capacity = unit.hitPoints;
    }

    state.damage = total;

    if (models < state.models) {
        changeModels(unit, state, models);
    }

    checkShield(unit, state);
}

/** NON-LETHAL DAMAGE: goes on the marker but never removes a model by itself. */
export function nonLethalDamage(
    game: Game,
    unit: PlayUnit,
    amount: number,
): void {
    const state = game.units[unit.id];
    state.damage += amount;
    checkShield(unit, state);
}

/** Remove one model, along with the damage it had taken. */
export function loseModel(game: Game, unit: PlayUnit): void {
    const state = game.units[unit.id];

    if (state.models > 0) {
        const capacity = modelCapacity(unit, state);
        damage(game, unit, Math.max(0, capacity - state.damage));
    }
}

/** HEAL takes damage off; it never brings back a model or the Shielded status. */
export function heal(game: Game, unit: PlayUnit, amount: number): void {
    const state = game.units[unit.id];
    state.damage = Math.max(0, state.damage - amount);
}

/** RESPAWN, or taking back a mistake. */
export function returnModel(game: Game, unit: PlayUnit): void {
    const state = game.units[unit.id];
    changeModels(unit, state, state.models + 1);
}

/** RESPAWN may not lift a unit into a higher supply bracket (rulebook, RESPAWN). */
export const respawnRaisesSupply = (
    unit: PlayUnit,
    state: UnitState,
): boolean =>
    supplyFor(unit, state.models + 1) > currentSupply(unit, state) ||
    state.models === 0;

export function toggleActivated(
    game: Game,
    unit: PlayUnit,
    phase: number,
): void {
    const { activated } = game.units[unit.id];
    activated[phase] = !activated[phase];
}

/** Units on the table that still have to act this phase. */
export const waitingUnits = (game: Game, { roster }: Table): PlayUnit[] =>
    game.phase >= SCORING
        ? []
        : roster.units.filter((unit) => {
              const state = game.units[unit.id];

              return (
                  state.at === 'table' &&
                  !unit.structure &&
                  !state.activated[game.phase] &&
                  (game.phase !== COMBAT || state.engaged)
              );
          });

// ── Abilities ───────────────────────────────────────────────────────────

export type AbilityStatus =
    | { can: true }
    | {
          can: false;
          reason:
              | 'used'
              | 'used-once'
              | 'phase'
              | 'reserve'
              | 'destroyed'
              | 'exhausted'
              | 'resource';
      };

const abilityKey = (ability: CardAbility): string =>
    `${ability.phase ?? 'Any'}|${ability.name}`;

const oncePerGame = (ability: CardAbility): boolean =>
    /once per game/i.test(ability.text);
const repeatable = (ability: CardAbility): boolean =>
    /REPEATABLE/.test(ability.text);
const keepsCardReady = (ability: CardAbility): boolean =>
    /Do not Exhaust this card/i.test(ability.text);

/** Any-phase abilities work in the three phases with activations, not while scoring. */
export const inPhase = (game: Game, phase: string | null): boolean =>
    game.phase < SCORING &&
    (phase === null || phase === 'Any' || phase === GAME_PHASES[game.phase]);

export const readyCards = (game: Game, { roster }: Table): PlayCard[] =>
    roster.cards.filter(
        (card) => card.exhaustible && !game.exhausted.includes(card.id),
    );

/** Ready cards that can pay for a unit's ability. */
export const payingCards = (game: Game, table: Table): PlayCard[] =>
    readyCards(game, table).filter((card) => card.resource > 0);

const readyResource = (game: Game, table: Table): number =>
    payingCards(game, table).reduce((sum, card) => sum + card.resource, 0);

export function unitAbilityStatus(
    game: Game,
    table: Table,
    unit: PlayUnit,
    ability: CardAbility,
): AbilityStatus {
    const state = game.units[unit.id];
    const key = abilityKey(ability);

    if (state.usedOnce.includes(key)) {
        return { can: false, reason: 'used-once' };
    }

    if (state.used.includes(key)) {
        return { can: false, reason: 'used' };
    }

    if (state.at === 'destroyed') {
        return { can: false, reason: 'destroyed' };
    }

    if (state.at === 'reserve' && !/in Reserves/.test(ability.text)) {
        return { can: false, reason: 'reserve' };
    }

    if (!inPhase(game, ability.phase)) {
        return { can: false, reason: 'phase' };
    }

    const cost = costAmount(ability.cost);

    // One less, because many cards and units can lower a cost by 1.
    if (
        cost !== 0 &&
        readyResource(game, table) < (cost === 'X' ? 1 : cost - 1)
    ) {
        return { can: false, reason: 'resource' };
    }

    return { can: true };
}

export function useUnitAbility(
    game: Game,
    unit: PlayUnit,
    ability: CardAbility,
    payWith: string[],
): void {
    const state = game.units[unit.id];
    const key = abilityKey(ability);

    if (oncePerGame(ability)) {
        state.usedOnce.push(key);
    } else if (!repeatable(ability)) {
        state.used.push(key);
    }

    game.exhausted.push(...payWith);

    const cost = selfDamage(ability);

    if (cost > 0) {
        nonLethalDamage(game, unit, cost);
    }
}

/** Damage an ability does to the unit that uses it, such as Stimpack. */
export const selfDamage = (ability: CardAbility): number =>
    Number(
        /^This Unit suffers NON-LETHAL DAMAGE \((\d+)\)/.exec(
            ability.text,
        )?.[1],
    ) || 0;

export function cardAbilityStatus(
    game: Game,
    card: PlayCard,
    ability: CardAbility,
): AbilityStatus {
    const key = `${card.id}|${abilityKey(ability)}`;

    if (game.cardUsedOnce.includes(key)) {
        return { can: false, reason: 'used-once' };
    }

    if (game.cardUsed.includes(key)) {
        return { can: false, reason: 'used' };
    }

    if (game.exhausted.includes(card.id)) {
        return { can: false, reason: 'exhausted' };
    }

    return inPhase(game, ability.phase)
        ? { can: true }
        : { can: false, reason: 'phase' };
}

export const exhaustsCard = (ability: CardAbility): boolean =>
    !keepsCardReady(ability);

export function useCardAbility(
    game: Game,
    card: PlayCard,
    ability: CardAbility,
): void {
    const key = `${card.id}|${abilityKey(ability)}`;

    if (oncePerGame(ability)) {
        game.cardUsedOnce.push(key);
    }

    if (keepsCardReady(ability)) {
        game.cardUsed.push(key);
    } else {
        game.exhausted.push(card.id);
    }

    if (/claim the First Player Marker/i.test(ability.text)) {
        game.first = 'you';
    }
}

/** Some abilities return an exhausted card to Ready. */
export function readyCard(game: Game, card: PlayCard): void {
    game.exhausted = game.exhausted.filter((id) => id !== card.id);
}

// ── Mission markers ─────────────────────────────────────────────────────

/** 1 and 3 are red, 2 and 4 blue, 5 neutral. */
export const markerColour = (marker: number): 'red' | 'blue' | 'neutral' =>
    marker === 5 ? 'neutral' : marker % 2 === 1 ? 'red' : 'blue';

export const markerNumbersOf = (game: Game): number[] =>
    Object.keys(game.markers).map(Number);

/** Whether a marker is on the table and switched on. */
export function markerActive(game: Game, marker: number): boolean {
    const state = game.markers[marker];

    return (
        !state.removed && (!scoringOf(game).activation || state.activated > 0)
    );
}

/** Markers to pick from when this round still has to switch one on, otherwise empty. */
export function markersToActivate(game: Game): number[] {
    const activation = scoringOf(game).activation;

    if (
        !activation ||
        game.round < activation.from ||
        activation.fixed[game.round] !== undefined ||
        markerNumbersOf(game).some(
            (marker) => game.markers[marker].activated === game.round,
        )
    ) {
        return [];
    }

    return activation.pool.filter(
        (marker) => game.markers[marker]?.activated === 0,
    );
}

export function activateMarker(game: Game, marker: number): void {
    game.markers[marker].activated = game.round;
}

function activateFixedMarker(game: Game): void {
    const marker = scoringOf(game).activation?.fixed[game.round];

    if (marker !== undefined && game.markers[marker]) {
        activateMarker(game, marker);
    }
}

export function markerWorth(game: Game, marker: number, who: Side): number {
    const state = game.markers[marker];
    const colour = markerColour(marker);
    const mine = who === 'you' ? game.colour : otherColour(game.colour);
    const side: MarkerContext['side'] =
        colour === 'neutral' ? 'neutral' : colour === mine ? 'own' : 'theirs';

    return scoringOf(game).marker({
        round: game.round,
        side,
        activated: state.activated,
        taken: state.before !== null && state.before !== who,
        sabotage: state.sabotage,
    });
}

const otherColour = (colour: 'red' | 'blue'): 'red' | 'blue' =>
    colour === 'red' ? 'blue' : 'red';

// ── Scoring ─────────────────────────────────────────────────────────────

/** Supply the opponent scores: your losses this round, plus units still in Reserves when the game ends. */
export function ownSupplyLost(game: Game, table: Table): number {
    const last = isFinalRound(game, table) && game.phase === SCORING;
    const counted = table.roster.units.reduce((sum, unit) => {
        const state = game.units[unit.id];
        const stranded =
            last && !unit.token && state.at === 'reserve'
                ? currentSupply(unit, state)
                : 0;

        return sum + state.supplyLost + stranded;
    }, 0);

    return Math.max(0, counted + game.counts.ownSupply);
}

/** Nothing on the table and nothing left to bring on. */
export const isWipedOut = (game: Game, { roster }: Table): boolean =>
    roster.units.length > 0 &&
    roster.units.every((unit) => {
        const { at } = game.units[unit.id];

        return unit.token ? at !== 'table' : at === 'destroyed';
    });

export function roundPoints(game: Game, table: Table): Record<Side, number> {
    const scoring = scoringOf(game);
    const last = isFinalRound(game, table);
    const tally =
        scoring.tally && (last || !scoring.tally.finalRound)
            ? scoring.tally.worth
            : 0;
    const points = {
        you: game.counts.enemySupply + game.counts.you * tally,
        opponent: ownSupplyLost(game, table) + game.counts.opponent * tally,
    };

    for (const marker of markerNumbersOf(game)) {
        const { owner } = game.markers[marker];

        if (owner && markerActive(game, marker)) {
            points[owner] += markerWorth(game, marker, owner);
        }

        if (scoring.claims && last && markerColour(marker) !== 'neutral') {
            const side: Side =
                markerColour(marker) === game.colour ? 'you' : 'opponent';

            if (owner === null || owner === side) {
                points[side] += scoring.claims.unclaimed;
            }
        }
    }

    if (isWipedOut(game, table)) {
        points.opponent += WIPE_OUT_VP;
    }

    if (game.counts.enemyWiped) {
        points.you += WIPE_OUT_VP;
    }

    return points;
}

// ── Moving on ───────────────────────────────────────────────────────────

/** Go to the next phase, or score the round and start the next one. */
export function advance(game: Game, table: Table): void {
    if (game.result) {
        return;
    }

    if (game.phase < SCORING) {
        game.phase++;

        return;
    }

    const scored = roundPoints(game, table);
    game.points.you += scored.you;
    game.points.opponent += scored.opponent;
    game.history.push(scored);
    game.result = gameResult(game, table);

    if (!game.result) {
        startRound(game, table);
    }
}

function gameResult(game: Game, table: Table): Game['result'] {
    const { you, opponent } = game.points;
    const lead = Math.abs(you - opponent);
    const winner =
        you === opponent ? null : you > opponent ? 'you' : 'opponent';
    const instant = table.side.instant_win_lead;

    if (instant !== null && lead >= instant) {
        return { winner, reason: `A lead of ${lead} VP ends the game.` };
    }

    if (isWipedOut(game, table) || game.counts.enemyWiped) {
        return { winner, reason: 'One army has nothing left on the table.' };
    }

    return isFinalRound(game, table)
        ? { winner, reason: `All ${table.side.game_length} rounds are played.` }
        : null;
}

function startRound(game: Game, { roster }: Table): void {
    const { you, opponent } = game.points;
    const removeScored = scoringOf(game).activation !== undefined;

    for (const marker of markerNumbersOf(game)) {
        const state = game.markers[marker];

        if (removeScored && state.activated > 0 && state.owner) {
            state.removed = true;
            state.owner = null;
        }

        state.before = state.owner;
    }

    for (const unit of roster.units) {
        const state = game.units[unit.id];
        state.activated = [false, false, false];
        state.engaged = false;
        state.used = [];
        state.supplyLost = 0;

        if (unit.timed && state.at === 'table') {
            takeOff(game, unit);
        }
    }

    game.exhausted = [];
    game.cardUsed = [];
    game.counts = noCounts();
    game.first =
        you === opponent ? 'roll-off' : you < opponent ? 'you' : 'opponent';
    game.round++;
    game.phase = MOVEMENT;
    activateFixedMarker(game);
}
