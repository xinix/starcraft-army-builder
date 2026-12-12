<script setup lang="ts">
import type { CommandIcon } from '@/composables/useArmyBuilder';

defineProps<{ name: CommandIcon }>();

// Generic glyphs only: no game art or logos.
const paths: Record<CommandIcon, string> = {
    terran: 'M20 70 L50 20 L80 70 L65 70 L50 45 L35 70Z M30 80 H70',
    zerg: 'M50 15 C30 35 25 55 35 85 M50 15 C70 35 75 55 65 85 M50 15 V60 M20 40 C35 45 40 60 35 85 M80 40 C65 45 60 60 65 85',
    protoss: 'M50 12 L82 50 L50 88 L18 50Z M50 28 L68 50 L50 72 L32 50Z',
    faction: 'M25 15 H75 V60 L50 85 L25 60Z',
    building: 'M15 80 V45 L35 30 V45 L55 30 V45 L75 30 V80Z M15 80 H85',
    scale: 'M18 18 H82 V82 H18Z M18 50 H82 M50 18 V82',
    squad: 'M25 40 A10 10 0 1 0 45 40 A10 10 0 1 0 25 40 M55 40 A10 10 0 1 0 75 40 A10 10 0 1 0 55 40 M20 80 C20 60 50 60 50 80 C50 60 80 60 80 80',
    upgrade: 'M50 15 L80 50 H62 V85 H38 V50 H20Z',
    core: 'M22 50 A28 28 0 1 0 78 50 A28 28 0 1 0 22 50 M50 22 V78 M22 50 H78',
    elite: 'M50 15 L60 40 L87 40 L65 57 L73 84 L50 68 L27 84 L35 57 L13 40 L40 40Z',
    support: 'M40 18 H60 V40 H82 V60 H60 V82 H40 V60 H18 V40 H40Z',
    air: 'M50 15 L60 50 L88 62 L60 62 L56 85 L50 78 L44 85 L40 62 L12 62 L40 50Z',
    hero: 'M18 72 L24 30 L40 50 L50 22 L60 50 L76 30 L82 72Z',
    mission: 'M28 14 H72 V86 H28Z M38 30 H62 M38 44 H62 M38 58 H54',
    map: 'M14 24 H86 V76 H14Z M44 50 A6 6 0 1 0 56 50 A6 6 0 1 0 44 50',
};
</script>

<template>
    <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        style="color: var(--sc-accent)"
    >
        <path
            :d="paths[name]"
            stroke="currentColor"
            stroke-width="4"
            fill="none"
        />
    </svg>
</template>
