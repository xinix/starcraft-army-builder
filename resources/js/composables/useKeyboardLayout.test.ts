import { describe, expect, it } from 'vite-plus/test';
import {
    GRID_CODES,
    LAYOUT_LABELS,
    labelsFor,
    labelsFromLayoutMap,
    matchLayout,
} from '@/composables/useKeyboardLayout';

/** What Chrome's getLayoutMap() returns for the grid keys on a given layout. */
const layoutMap = (letters: string) =>
    new Map(GRID_CODES.map((code, i) => [code, letters[i].toLowerCase()]));

describe('keyboard layouts', () => {
    it('has 15 grid keys and 15 letters per layout', () => {
        expect(GRID_CODES).toHaveLength(15);

        for (const labels of Object.values(LAYOUT_LABELS)) {
            expect(labels).toHaveLength(15);
        }
    });

    it('keeps the grid by position and only changes the letters', () => {
        expect(LAYOUT_LABELS.azerty.slice(0, 5)).toEqual([
            'A',
            'Z',
            'E',
            'R',
            'T',
        ]);
        expect(LAYOUT_LABELS.azerty[5]).toBe('Q');
        expect(LAYOUT_LABELS.qwertz[10]).toBe('Y');
        expect(LAYOUT_LABELS.qwerty[14]).toBe('B');
    });

    it('shows QWERTY on Automatic when the browser cannot detect the layout', () => {
        expect(labelsFor('auto', null)).toEqual(LAYOUT_LABELS.qwerty);
    });

    it('uses the detected letters on Automatic', () => {
        const detected = labelsFromLayoutMap(layoutMap('AZERTQSDFGWXCVB'));

        expect(labelsFor('auto', detected)).toEqual(LAYOUT_LABELS.azerty);
        expect(matchLayout(detected)).toBe('azerty');
    });

    it('lets a chosen layout win over detection', () => {
        const detected = labelsFromLayoutMap(layoutMap('AZERTQSDFGWXCVB'));

        expect(labelsFor('qwertz', detected)).toEqual(LAYOUT_LABELS.qwertz);
    });

    it('reports other layouts without naming them', () => {
        // Dvorak's left letter block.
        const detected = labelsFromLayoutMap(layoutMap("'<>PYAOEUI;QJKX"));

        expect(detected?.[3]).toBe('P');
        expect(matchLayout(detected)).toBeNull();
    });

    it('ignores incomplete layout maps', () => {
        expect(labelsFromLayoutMap(new Map([['KeyQ', 'q']]))).toBeNull();
        expect(labelsFromLayoutMap(null)).toBeNull();
    });
});
