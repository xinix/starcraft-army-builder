<script setup lang="ts">
import { computed } from 'vue';
import { DEPLOYMENT_PAIRS, deploymentMap } from '@/lib/cardArt';
import type { Deployment, ScaleInfo } from '@/types/army';

const props = defineProps<{
    deployment: Deployment;
    scale: ScaleInfo;
    selected?: boolean;
    /** Name of the layout printed on the other side of the same card. */
    otherSide?: string;
}>();

/** The map layout printed on Archon's card: the battlefield without banner and labels. */
const map = computed(() => deploymentMap(props.deployment.slug));
const hasOtherSide = computed(() =>
    DEPLOYMENT_PAIRS.some((pair) => pair.includes(props.deployment.slug)),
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
    <div class="card scard dcard" :class="{ sel: selected }">
        <div class="cat">Deployment card · {{ scale.name }}</div>
        <div class="ttl">{{ deployment.name }}</div>
        <figure class="dmap">
            <img
                :src="map"
                width="720"
                height="400"
                :alt="`${deployment.name} map layout: deployment zones and mission markers`"
                loading="lazy"
                decoding="async"
            />
        </figure>
        <dl class="stats">
            <dt>MISSION MARKERS</dt>
            <dd>{{ deployment.markers }}</dd>
            <dt>BATTLEFIELD</dt>
            <dd>
                {{ scale.battlefield[1] }}″ × {{ scale.battlefield[0] }}″ ·
                {{ centimetres }} cm
            </dd>
            <template v-if="hasOtherSide && otherSide">
                <dt>OTHER SIDE</dt>
                <dd>{{ otherSide }}</dd>
            </template>
        </dl>
    </div>
</template>
