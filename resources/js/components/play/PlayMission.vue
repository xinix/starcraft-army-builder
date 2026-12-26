<script setup lang="ts">
import { computed } from 'vue';
import { usePlayMode } from '@/composables/usePlay';
import { deploymentMap, missionFace } from '@/lib/cardArt';

const { game, mission, deployment } = usePlayMode();
const card = computed(() => missionFace(mission.value.slug, game.value!.scale));
</script>

<template>
    <div class="pm-scroll">
        <div class="pm-column pm-mission">
            <img
                :src="card.src"
                :width="card.width"
                :height="card.height"
                :alt="`${mission.name} mission card, ${card.label} side`"
            />
            <div>
                <h2 class="pm-h">{{ deployment.name }}</h2>
                <img
                    :src="deploymentMap(deployment.slug)"
                    :alt="`${deployment.name} deployment map with the mission markers`"
                    class="pm-tactical"
                />
                <p class="pm-small">
                    Cards © Archon and Blizzard Entertainment, shown with
                    Archon’s permission.
                </p>
            </div>
        </div>
    </div>
</template>
