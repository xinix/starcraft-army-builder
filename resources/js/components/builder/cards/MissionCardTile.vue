<script setup lang="ts">
import { computed } from 'vue';
import type { EngagementScale, Mission } from '@/types/army';

const props = defineProps<{
    mission: Mission;
    scale: EngagementScale;
    selected?: boolean;
}>();

const side = computed(() => props.mission.sides[props.scale]);
</script>

<template>
    <div class="card scard" :class="{ sel: selected }">
        <div class="cat">Mission card · {{ scale }}</div>
        <div class="ttl">{{ mission.name }}</div>
        <template v-if="side">
            <div class="mstats">
                <div>
                    <b>{{ side.starting_supply }}</b
                    ><span>Starting supply</span>
                </div>
                <div>
                    <b>+{{ side.supply_per_round }}</b><span>Per round</span>
                </div>
                <div><b>{{ side.game_length }}</b><span>Rounds</span></div>
            </div>
            <dl class="stats">
                <dt>MARKERS START</dt>
                <dd style="text-transform: capitalize">
                    {{ side.markers_start }}
                </dd>
                <dt>INSTANT WIN</dt>
                <dd>
                    {{
                        side.instant_win_lead
                            ? `Lead by ${side.instant_win_lead}+ VP`
                            : '—'
                    }}
                </dd>
            </dl>
        </template>
        <p class="note">{{ mission.note ?? 'Scoring: see the card.' }}</p>
    </div>
</template>
