<script setup lang="ts">
import { ref, watch } from 'vue';
import GameIcon from '@/components/builder/GameIcon.vue';
import type { CommandIcon } from '@/composables/useArmyBuilder';

/** Card art inside an .art box with the abbreviation on top; the glyph stands in when the image fails. */
const props = defineProps<{
    src: string;
    icon: CommandIcon;
    abbreviation: string;
    /** Portraits keep the head in view; illustrations stay centred. */
    portrait?: boolean;
}>();

const failed = ref(false);
watch(
    () => props.src,
    () => (failed.value = false),
);
</script>

<template>
    <img
        v-if="!failed"
        :src="src"
        class="art-img"
        :class="{ portrait }"
        alt=""
        loading="lazy"
        decoding="async"
        @error="failed = true"
    />
    <GameIcon v-else :name="icon" />
    <b class="art-abbr">{{ abbreviation }}</b>
</template>
