import type { Game } from '@/lib/play/game';
import type { PlayArmy } from '@/types/play';

/**
 * What play mode keeps on the device: the armies opened here, newest first, and the game in
 * progress with its own copy of the army, so later changes to the list don't touch the game.
 */
const ARMIES_KEY = 'play:armies';
const GAME_KEY = 'play:game';
const MAX_ARMIES = 6;

export type SavedGame = { army: PlayArmy; game: Game; savedAt: string };

function read<T>(key: string): T | null {
    try {
        return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
    } catch {
        return null;
    }
}

/** False when the browser refuses, for example in a private window or when its storage is full. */
function write(key: string, value: unknown): boolean {
    try {
        localStorage.setItem(key, JSON.stringify(value));

        return true;
    } catch {
        return false;
    }
}

export const savedArmies = (): PlayArmy[] => {
    const armies = read<PlayArmy[]>(ARMIES_KEY);

    return Array.isArray(armies) ? armies : [];
};

export const saveArmy = (army: PlayArmy): boolean =>
    write(
        ARMIES_KEY,
        [army, ...savedArmies().filter((a) => a.key !== army.key)].slice(
            0,
            MAX_ARMIES,
        ),
    );

export function savedGame(): SavedGame | null {
    const saved = read<SavedGame>(GAME_KEY);

    return saved?.game?.version === 1 && saved.army ? saved : null;
}

/** The saved game while it is still being played, so not after its result is in. */
export function gameInProgress(): SavedGame | null {
    const saved = savedGame();

    return saved && !saved.game.result ? saved : null;
}

export const saveGame = (army: PlayArmy, game: Game): boolean =>
    write(GAME_KEY, { army, game, savedAt: new Date().toISOString() });

export const clearGame = (): void => localStorage.removeItem(GAME_KEY);
