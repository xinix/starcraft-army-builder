<script setup lang="ts">
import { computed } from 'vue';
import type { Deployment, ScaleInfo } from '@/types/army';

const props = defineProps<{
    deployment: Deployment;
    scale: ScaleInfo;
    selected?: boolean;
}>();

/** Outline at the battlefield's proportions; the layout itself is printed on the card. */
const width = computed(
    () => (100 * props.scale.battlefield[0]) / props.scale.battlefield[1],
);
/** The rulebook writes table sizes short side first: 36″ × 54″. */
const centimetres = computed(() =>
    [...props.scale.battlefield]
        .reverse()
        .map((inches) => Math.round(inches * 2.54))
        .join(' × '),
);
</script>

<template>
    <div class="card scard" :class="{ sel: selected }">
        <div class="cat">Deployment card · {{ scale.name }}</div>
        <div class="ttl">{{ deployment.name }}</div>
        <div class="map">
            <svg
                :viewBox="`0 0 ${width + 20} 120`"
                :width="width + 20"
                height="120"
            >
                <rect
                    x="10"
                    y="10"
                    :width="width"
                    height="100"
                    fill="rgba(0,0,0,.35)"
                    stroke="var(--edge-hi)"
                    stroke-dasharray="4 3"
                />
                <text
                    :x="10 + width / 2"
                    y="64"
                    text-anchor="middle"
                    fill="var(--sc-muted)"
                    font-size="11"
                >
                    {{ scale.battlefield[1] }}″ × {{ scale.battlefield[0] }}″
                </text>
            </svg>
        </div>
        <dl class="stats">
            <dt>MISSION MARKERS</dt>
            <dd>{{ deployment.markers }}</dd>
            <dt>BATTLEFIELD</dt>
            <dd>{{ centimetres }} cm</dd>
        </dl>
    </div>
</template>
