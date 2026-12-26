<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { useEventListener } from '@vueuse/core';
import { ref } from 'vue';
import BuilderTopBar from '@/components/builder/BuilderTopBar.vue';
import CardViewerDialog from '@/components/builder/CardViewerDialog.vue';
import CommandCard from '@/components/builder/CommandCard.vue';
import DeviceArmiesDialog from '@/components/builder/DeviceArmiesDialog.vue';
import GameMenu from '@/components/builder/GameMenu.vue';
import PresetArmiesDialog from '@/components/builder/PresetArmiesDialog.vue';
import SavedArmiesDialog from '@/components/builder/SavedArmiesDialog.vue';
import ShareDialog from '@/components/builder/ShareDialog.vue';
import SelectionPanel from '@/components/builder/SelectionPanel.vue';
import SlotMatrix from '@/components/builder/SlotMatrix.vue';
import ArmyBoard from '@/components/builder/steps/ArmyBoard.vue';
import FactionStep from '@/components/builder/steps/FactionStep.vue';
import ScenarioStep from '@/components/builder/steps/ScenarioStep.vue';
import {
    provideArmyBuilder,
    STEPS,
    useArmyBuilder,
} from '@/composables/useArmyBuilder';
import { bootConsole } from '@/lib/consoleBoot';
import type { Catalog, SavedArmyList } from '@/types/army';

const props = defineProps<{
    catalog: Catalog;
    armyList: SavedArmyList | null;
}>();

const builder = useArmyBuilder(props.catalog, props.armyList);
provideArmyBuilder(builder);

const { state, race, toastMessage } = builder;

/** Slide the console in when arriving from another page, not after a save or load. */
const consoleBoot = bootConsole();

/** On phones the console shows one panel at a time; on wider screens all three. */
type ConsolePanel = 'commands' | 'selection' | 'slots';
const consoleTab = ref<ConsolePanel>('commands');
const CONSOLE_TABS: { key: ConsolePanel; label: string }[] = [
    { key: 'commands', label: 'Commands' },
    { key: 'selection', label: 'Selected' },
    { key: 'slots', label: 'Army slots' },
];

/**
 * Keyboard control like the game: grid hotkeys, F1-F4 for steps, F10 for the menu,
 * I for the printed card, Tab to cycle, Del to remove, Esc to go back. While a dialog
 * is open it owns the keyboard.
 */
useEventListener('keydown', (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;

    if (event.key === 'F10') {
        event.preventDefault();
        builder.openDialog(state.dialog ? null : 'menu');

        return;
    }

    if (state.dialog) {
        if (event.key === 'Escape') {
            builder.openDialog(
                ['armies', 'device', 'presets'].includes(state.dialog)
                    ? 'menu'
                    : state.dialog === 'share'
                      ? state.shareReturn
                      : null,
            );
        }

        return;
    }

    if (target?.closest('input, textarea, select')) {
        return;
    }

    const step = STEPS.find((s) => s.hotkey === event.key);

    if (step) {
        event.preventDefault();
        builder.goTo(step.key);
    } else if (event.key === 'Tab') {
        event.preventDefault();
        builder.cycleSelection(event.shiftKey ? -1 : 1);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        builder.removeSelected();
    } else if (event.key === 'Escape') {
        builder.back();
    } else if (
        (event.key === 'i' || event.key === 'I') &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
    ) {
        event.preventDefault();
        builder.viewCards();
    } else if (
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.key.length === 1
    ) {
        builder.runHotkey(event.code);
    }
});
</script>

<template>
    <Head :title="armyList ? armyList.name : 'Army builder'" />

    <div id="builder-root" class="sc dark" :data-race="race">
        <BuilderTopBar />

        <main class="main">
            <FactionStep v-if="state.step === 'faction'" />
            <ScenarioStep v-else-if="state.step === 'scenario'" />
            <ArmyBoard v-else />
        </main>

        <footer
            class="console"
            :class="{ boot: consoleBoot }"
            :data-tab="consoleTab"
        >
            <nav class="console-tabs" aria-label="Console panels">
                <button
                    v-for="tab in CONSOLE_TABS"
                    :key="tab.key"
                    type="button"
                    :class="{
                        on: consoleTab === tab.key,
                        dot: tab.key === 'selection' && state.selection,
                    }"
                    :aria-pressed="consoleTab === tab.key"
                    @click="consoleTab = tab.key"
                >
                    {{ tab.label }}
                </button>
            </nav>
            <section class="cpanel cleft">
                <SlotMatrix />
            </section>
            <section class="ccenter">
                <SelectionPanel />
            </section>
            <section class="cpanel cright">
                <CommandCard />
            </section>
        </footer>

        <GameMenu v-if="state.dialog === 'menu'" />
        <SavedArmiesDialog v-else-if="state.dialog === 'armies'" />
        <DeviceArmiesDialog v-else-if="state.dialog === 'device'" />
        <PresetArmiesDialog v-else-if="state.dialog === 'presets'" />
        <ShareDialog v-else-if="state.dialog === 'share'" />
        <CardViewerDialog v-else-if="state.dialog === 'card'" />

        <div
            class="toast"
            :class="{ show: toastMessage, ok: toastMessage?.ok }"
            role="status"
            aria-live="polite"
        >
            {{ toastMessage?.text }}
        </div>
    </div>
</template>
