import { createInertiaApp } from '@inertiajs/vue3';
import { initializeTheme } from '@/composables/useAppearance';
import AuthLayout from '@/layouts/AuthLayout.vue';
import GameLayout from '@/layouts/GameLayout.vue';
import SettingsLayout from '@/layouts/settings/Layout.vue';
import { initializeConsoleBoot } from '@/lib/consoleBoot';
import { initializeFlashToast } from '@/lib/flashToast';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'Welcome':
            case name === 'Learn':
            case name === 'armies/Builder':
            case name === 'armies/Play':
            case name === 'armies/Print':
                // Full-screen pages with their own top bar.
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [GameLayout, SettingsLayout];
            default:
                // Every page wears the StarCraft II look; see CLAUDE.md.
                return GameLayout;
        }
    },
    withApp: (app) => {
        app.directive('focus', {
            mounted: (el: HTMLElement, shouldFocus) => {
                if (shouldFocus.value !== false) {
                    el.focus();
                }
            },
        });
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on page load...
initializeTheme();

// This will listen for flash toast data from the server...
initializeFlashToast();

// Lets the builder's console slide in each time the player enters the builder...
initializeConsoleBoot();
