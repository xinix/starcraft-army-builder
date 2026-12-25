<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import CommandTooltip from '@/components/builder/CommandTooltip.vue';
import GameIcon from '@/components/builder/GameIcon.vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { useKeyboardLayout } from '@/composables/useKeyboardLayout';

const { commands, state, runCommand } = useBuilder();
const { label } = useKeyboardLayout();

/** Track the hovered cell, not the command, so the tooltip follows state changes after a click. */
const hovered = ref<number | null>(null);
/** Card details follow the mouse only; on touch a tap runs the command, the Selected tab shows details. */
function hoverWithMouse(event: PointerEvent, index: number): void {
    if (event.pointerType === 'mouse') {
        hovered.value = index;
    }
}

const hoveredCommand = computed(() =>
    hovered.value === null ? null : commands.value[hovered.value],
);

// I opens the hovered command's printed card while its tooltip is open.
watch(hoveredCommand, (command) => (state.hovered = command?.detail ?? null));
watch(
    () => state.dialog,
    (dialog) => {
        if (dialog) {
            hovered.value = null;
        }
    },
);
onBeforeUnmount(() => (state.hovered = null));
</script>

<template>
    <div class="plabel">Command card</div>
    <div class="cmd-grid">
        <template v-for="(command, i) in commands" :key="i">
            <div v-if="!command" class="cmd empty" />
            <button
                v-else
                type="button"
                class="cmd"
                :class="{
                    on: command.active,
                    no: command.blocked,
                    lock: command.locked,
                    nav: command.variant === 'nav',
                    back: command.variant === 'back',
                    flash: state.flash === i,
                }"
                :style="
                    command.slot
                        ? { borderBottom: `2px solid var(--${command.slot})` }
                        : undefined
                "
                :aria-label="`${command.title} (${label(i)})`"
                @click="runCommand(i)"
                @pointerenter="hoverWithMouse($event, i)"
                @pointerleave="hovered = null"
            >
                <span class="hk">{{ label(i) }}</span>
                <span v-if="(command.count ?? 0) > 1" class="ct">{{
                    command.count
                }}</span>
                <GameIcon v-if="command.icon" :name="command.icon" class="ic" />
                <span class="ab">{{ command.label }}</span>
                <span
                    v-if="
                        command.cost?.gas !== undefined &&
                        command.cost.minerals === undefined
                    "
                    class="cs"
                    style="color: var(--gas)"
                    >{{ command.cost.gas }}</span
                >
                <span
                    v-else-if="command.cost?.minerals !== undefined"
                    class="cs"
                    style="color: var(--mineral)"
                    >{{ command.cost.minerals }}</span
                >
            </button>
        </template>
    </div>

    <!--
        The console panel clips its content, so the tooltip renders at the builder root.
        The v-if belongs on the Teleport: its target is server-rendered by this same page,
        and hydrating a Teleport into it breaks the page (no tooltips after that).
    -->
    <Teleport v-if="hoveredCommand" to="#builder-root">
        <CommandTooltip :command="hoveredCommand" :hotkey="label(hovered!)" />
    </Teleport>
</template>
