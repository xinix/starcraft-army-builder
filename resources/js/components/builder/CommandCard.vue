<script setup lang="ts">
import { ref } from 'vue';
import GameIcon from '@/components/builder/GameIcon.vue';
import ResourceIcon from '@/components/builder/ResourceIcon.vue';
import { HOTKEYS, useBuilder } from '@/composables/useArmyBuilder';
import type { Command } from '@/composables/useArmyBuilder';

const { commands, state, runCommand } = useBuilder();

const hovered = ref<{ command: Command; hotkey: string } | null>(null);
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
                :aria-label="`${command.title} (${HOTKEYS[i]})`"
                @click="runCommand(i)"
                @mouseenter="hovered = { command, hotkey: HOTKEYS[i] }"
                @mouseleave="hovered = null"
            >
                <span class="hk">{{ HOTKEYS[i] }}</span>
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

    <div v-if="hovered" class="tip show">
        <div class="h">
            <span>{{ hovered.command.title }}</span>
            <span class="k">{{ hovered.hotkey }}</span>
        </div>
        <div v-if="hovered.command.cost" class="cost">
            <span
                v-if="hovered.command.cost.minerals !== undefined"
                style="color: var(--mineral)"
            >
                <ResourceIcon type="minerals" width="12" height="12" />
                {{ hovered.command.cost.minerals }}
            </span>
            <span
                v-if="hovered.command.cost.gas !== undefined"
                style="color: var(--gas)"
            >
                <ResourceIcon type="gas" width="12" height="12" />
                {{ hovered.command.cost.gas }}
            </span>
        </div>
        <p v-if="hovered.command.description">
            {{ hovered.command.description }}
        </p>
        <p v-if="hovered.command.error" class="err">
            {{ hovered.command.error }}
        </p>
    </div>
</template>
