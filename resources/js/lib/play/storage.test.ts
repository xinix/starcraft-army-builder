import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { newGame } from '@/lib/play/game';
import { buildRoster } from '@/lib/play/roster';
import { clearGame, gameInProgress, saveGame } from '@/lib/play/storage';
import { presetArmies } from '@/lib/play/testArmy';

const army = presetArmies()[0];
const game = () =>
    newGame(
        {
            scale: army.scale,
            mission: '',
            deployment: '',
            colour: 'red',
            first: 'you',
        },
        buildRoster(army),
    );

describe('game in progress', () => {
    let stored: Map<string, string>;

    beforeEach(() => {
        stored = new Map();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => stored.get(key) ?? null,
            setItem: (key: string, value: string) => stored.set(key, value),
            removeItem: (key: string) => stored.delete(key),
        });
    });

    it('finds the game that is being played, until it is cleared', () => {
        expect(gameInProgress()).toBeNull();

        saveGame(army, { ...game(), round: 2 });
        expect(gameInProgress()?.army.name).toBe(army.name);
        expect(gameInProgress()?.game.round).toBe(2);

        clearGame();
        expect(gameInProgress()).toBeNull();
    });

    it('leaves out a finished game', () => {
        saveGame(army, {
            ...game(),
            result: { winner: 'you', reason: 'Most victory points' },
        });
        expect(gameInProgress()).toBeNull();
    });

    it('ignores a game it cannot read', () => {
        stored.set('play:game', '{broken');
        expect(gameInProgress()).toBeNull();

        stored.set('play:game', JSON.stringify({ army, game: { version: 0 } }));
        expect(gameInProgress()).toBeNull();
    });
});
