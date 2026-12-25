import { router } from '@inertiajs/vue3';

/**
 * Whether the builder's console is already on screen. The console slides in whenever the
 * player enters the builder from somewhere else (a fresh load, the homepage, Settings, a
 * printout), but not when the builder replaces itself, as after saving or loading a list.
 */
let consoleUp = false;

/** Any page other than the builder takes the console down. */
export function initializeConsoleBoot(): void {
    router.on('navigate', (event) => {
        if (event.detail.page.component !== 'armies/Builder') {
            consoleUp = false;
        }
    });
}

/** True when the console should slide in; call once as the builder mounts. */
export function bootConsole(): boolean {
    // The SSR server keeps this module between requests, and it only renders fresh loads.
    if (typeof window === 'undefined') {
        return true;
    }

    const boot = !consoleUp;
    consoleUp = true;

    return boot;
}
