<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { computed } from 'vue';
import ResourceIcon from '@/components/builder/ResourceIcon.vue';
import { STEPS, useBuilder } from '@/composables/useArmyBuilder';
import { home } from '@/routes';
import { ARMY_SLOTS } from '@/types/army';
import { APP_VERSION } from '@/lib/version';

const builder = useBuilder();
const { draft, state, limits, gasUsed, mineralsUsed, slots } = builder;

const stepIndex = computed(() => STEPS.findIndex((s) => s.key === state.step));
const slotsUsed = computed(() =>
    ARMY_SLOTS.reduce((sum, slot) => sum + slots.value[slot].used, 0),
);
const slotsTotal = computed(() =>
    ARMY_SLOTS.reduce((sum, slot) => sum + slots.value[slot].total, 0),
);
</script>

<template>
    <header class="topbar">
        <Link :href="home()" class="brand">
            ARMY BUILDER<small
                ><span class="brand-sub">STARCRAFT TMG</span
                ><span class="ver">v{{ APP_VERSION }}</span></small
            >
        </Link>

        <nav class="steps" aria-label="Builder steps">
            <button
                v-for="(step, i) in STEPS"
                :key="step.key"
                type="button"
                class="step"
                :class="{ on: step.key === state.step, done: i < stepIndex }"
                @click="builder.goTo(step.key)"
            >
                <kbd>{{ step.hotkey }}</kbd
                ><span
                    ><span class="step-n">{{ i + 1 }}. </span
                    >{{ step.label }}</span
                >
            </button>
        </nav>

        <input
            v-model="draft.name"
            class="list-name"
            maxlength="80"
            aria-label="Army list name"
            @keydown.stop
        />

        <div class="spacer" />

        <div class="res">
            <div
                class="r min"
                :class="{ over: mineralsUsed > limits.minerals }"
                title="Minerals: units and upgrades"
            >
                <ResourceIcon type="minerals" />{{
                    limits.minerals - mineralsUsed
                }}
                <span class="lim"
                    >{{ mineralsUsed }} / {{ limits.minerals }}</span
                >
            </div>
            <div
                class="r gas"
                :class="{ over: gasUsed > limits.gas }"
                title="Vespene gas: tactical cards"
            >
                <ResourceIcon type="gas" />{{ limits.gas - gasUsed }}
                <span class="lim">{{ gasUsed }} / {{ limits.gas }}</span>
            </div>
            <div
                class="r sup"
                :class="{ over: slotsUsed > slotsTotal }"
                title="Army slots used / available"
            >
                <ResourceIcon type="slots" />{{ slotsUsed }}/{{ slotsTotal }}
            </div>
        </div>

        <button
            type="button"
            class="menu-btn"
            :aria-expanded="state.dialog !== null"
            @click="builder.openDialog(state.dialog ? null : 'menu')"
        >
            MENU<kbd>F10</kbd>
        </button>
    </header>
</template>
