<script setup lang="ts">
import { computed } from 'vue';
import { usePlayMode } from '@/composables/usePlay';
import { activateMarker, markersToActivate } from '@/lib/play/game';

/** Supply Drop: one random marker comes on at the start of a round. The players may have rolled for it already. */
const play = usePlayMode();
const markers = computed(() => markersToActivate(play.game.value!));

const activate = (marker: number) =>
    play.change((g) => activateMarker(g, marker));

const roll = () =>
    activate(markers.value[Math.floor(Math.random() * markers.value.length)]);
</script>

<template>
    <section v-if="markers.length" class="pm-frame pm-prompt">
        <p>
            Start of round {{ play.game.value!.round }}: one random mission
            marker comes on. Roll here, or tap the one you rolled at the table.
        </p>
        <div class="pm-choice">
            <button type="button" class="pm-btn go" @click="roll">Roll</button>
            <button
                v-for="marker in markers"
                :key="marker"
                type="button"
                class="pm-btn"
                :aria-label="`Activate marker ${marker}`"
                @click="activate(marker)"
            >
                {{ marker }}
            </button>
        </div>
    </section>
</template>
