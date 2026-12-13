import { createGlobalState, useStorage } from '@vueuse/core';
import { computed, ref } from 'vue';

/**
 * Command card hotkeys follow key positions, like SC2's grid hotkeys: the top-left key of
 * the letter block is always the top-left command, whatever letter is printed on it.
 * The keyboard layout only decides which letters the badges show.
 */

/** Physical keys of the 3 × 5 command grid (`KeyboardEvent.code`, named after QWERTY). */
export const GRID_CODES = [
    'KeyQ',
    'KeyW',
    'KeyE',
    'KeyR',
    'KeyT',
    'KeyA',
    'KeyS',
    'KeyD',
    'KeyF',
    'KeyG',
    'KeyZ',
    'KeyX',
    'KeyC',
    'KeyV',
    'KeyB',
] as const;

export type KeyboardLayout = 'auto' | 'qwerty' | 'qwertz' | 'azerty';
export type FixedLayout = Exclude<KeyboardLayout, 'auto'>;

/** Letters on the grid keys for each layout, in GRID_CODES order. */
export const LAYOUT_LABELS: Record<FixedLayout, string[]> = {
    qwerty: 'QWERTASDFGZXCVB'.split(''),
    qwertz: 'QWERTASDFGYXCVB'.split(''),
    azerty: 'AZERTQSDFGWXCVB'.split(''),
};

export const LAYOUT_NAMES: Record<KeyboardLayout, string> = {
    auto: 'Automatic',
    qwerty: 'QWERTY',
    qwertz: 'QWERTZ',
    azerty: 'AZERTY',
};

export const STORAGE_KEY = 'army-builder:keyboard';

/** The letters the browser reports for the grid keys, or null when it can't tell. */
export function labelsFromLayoutMap(
    map: Map<string, string> | null,
): string[] | null {
    if (!map) {
        return null;
    }

    const labels = GRID_CODES.map((code) => map.get(code)?.toUpperCase());

    return labels.every((label) => label && label.length === 1)
        ? (labels as string[])
        : null;
}

/** The common layout that matches detected letters, if any. */
export function matchLayout(labels: string[] | null): FixedLayout | null {
    if (!labels) {
        return null;
    }

    const found = (Object.keys(LAYOUT_LABELS) as FixedLayout[]).find(
        (layout) => LAYOUT_LABELS[layout].join('') === labels.join(''),
    );

    return found ?? null;
}

/** Badge letters for a setting; Automatic falls back to QWERTY when nothing was detected. */
export function labelsFor(
    layout: KeyboardLayout,
    detected: string[] | null,
): string[] {
    if (layout === 'auto') {
        return detected ?? LAYOUT_LABELS.qwerty;
    }

    return LAYOUT_LABELS[layout];
}

type LayoutMapNavigator = Navigator & {
    keyboard?: { getLayoutMap?: () => Promise<Map<string, string>> };
};

export const useKeyboardLayout = createGlobalState(() => {
    /** Per browser, not per account: a keyboard belongs to the device it's plugged into. */
    const layout = useStorage<KeyboardLayout>(STORAGE_KEY, 'auto');
    const detected = ref<string[] | null>(null);

    // Chrome and Edge can report the actual layout; Firefox and Safari can't.
    const nav =
        typeof navigator === 'undefined'
            ? undefined
            : (navigator as LayoutMapNavigator);

    nav?.keyboard
        ?.getLayoutMap?.()
        .then((map) => (detected.value = labelsFromLayoutMap(map)))
        .catch(() => (detected.value = null));

    const labels = computed(() => labelsFor(layout.value, detected.value));

    /** Hotkey letter for a command card cell. */
    const label = (index: number): string => labels.value[index] ?? '';

    return {
        layout,
        detected,
        detectedLayout: computed(() => matchLayout(detected.value)),
        labels,
        label,
    };
});
