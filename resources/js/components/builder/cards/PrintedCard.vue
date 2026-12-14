<script setup lang="ts">
import type { CardFace } from '@/lib/cardArt';

defineProps<{
    face: CardFace;
    alt: string;
    selected?: boolean;
}>();
</script>

<template>
    <button
        type="button"
        class="card pcard"
        :class="{
            sel: selected,
            portrait: face.height > face.width,
        }"
        :aria-pressed="selected"
    >
        <img
            :src="face.src"
            :width="face.width"
            :height="face.height"
            :alt="alt"
            loading="lazy"
            decoding="async"
        />
    </button>
</template>
