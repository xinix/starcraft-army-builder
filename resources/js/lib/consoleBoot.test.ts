import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

type Listener = (event: { detail: { page: { component: string } } }) => void;

const listeners: Listener[] = [];

vi.mock('@inertiajs/vue3', () => ({
    router: {
        on: (_name: string, listener: Listener) => listeners.push(listener),
    },
}));

const { bootConsole, initializeConsoleBoot } =
    await import('@/lib/consoleBoot');

const visit = (component: string) =>
    listeners.forEach((listener) =>
        listener({ detail: { page: { component } } }),
    );

describe('console boot', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('slides in on entering the builder, not when the builder replaces itself', () => {
        vi.stubGlobal('window', {});
        initializeConsoleBoot();

        visit('armies/Builder');
        expect(bootConsole()).toBe(true); // fresh load

        visit('armies/Builder');
        expect(bootConsole()).toBe(false); // saved or loaded a list

        visit('settings/Profile');
        visit('armies/Builder');
        expect(bootConsole()).toBe(true); // back from Settings

        visit('Welcome');
        visit('armies/Builder');
        expect(bootConsole()).toBe(true); // from the homepage
    });

    it('slides in on every server render, so the HTML matches a fresh load', () => {
        expect(bootConsole()).toBe(true);
        expect(bootConsole()).toBe(true);
    });
});
