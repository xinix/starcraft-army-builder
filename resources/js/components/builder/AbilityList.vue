<script setup lang="ts">
import type { CardAbility } from '@/types/army';

/**
 * Special abilities as printed on a card: phase label, name, type badge, cost and rules text.
 * `source` marks an ability that an upgrade adds.
 */
defineProps<{
    abilities: (CardAbility & { source?: string })[];
}>();

const phaseClass = (phase: string | null): string =>
    `ph-${(phase ?? 'any').toLowerCase()}`;
</script>

<template>
    <ul class="abil">
        <li
            v-for="(ability, i) in abilities"
            :key="`${ability.source ?? ''}-${ability.name}-${i}`"
        >
            <div class="abil-head">
                <span class="abil-phase" :class="phaseClass(ability.phase)">{{
                    ability.phase ?? 'Any'
                }}</span>
                <b class="abil-name">{{ ability.name }}</b>
                <span
                    v-if="ability.type"
                    class="abil-type"
                    :class="`t-${ability.type.toLowerCase()}`"
                    >{{ ability.type }}</span
                >
                <span v-if="ability.cost" class="abil-cost">{{
                    ability.cost
                }}</span>
            </div>
            <small v-if="ability.source" class="abil-src"
                >Upgrade · {{ ability.source }}</small
            >
            <p class="abil-text">{{ ability.text }}</p>
        </li>
    </ul>
</template>
