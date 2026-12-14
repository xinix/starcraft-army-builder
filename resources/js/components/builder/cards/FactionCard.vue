<script setup lang="ts">
import CardArt from '@/components/builder/CardArt.vue';
import { cardThumb } from '@/lib/cardArt';
import { ARMY_SLOTS } from '@/types/army';
import type { Faction } from '@/types/army';

defineProps<{
    faction: Faction;
    selected?: boolean;
    hotkey?: string;
}>();

const resources = {
    terran: ['Command Points', 'CP'],
    zerg: ['Biomass', 'BM'],
    protoss: ['Psionic Energy', 'PE'],
} as const;
</script>

<template>
    <div class="card fcard" :class="{ sel: selected }">
        <span v-if="hotkey" class="key">{{ hotkey }}</span>
        <div class="sub">FACTION CARD</div>
        <div class="ttl">{{ faction.name }}</div>
        <div class="art">
            <CardArt
                :src="cardThumb(faction.slug)"
                :icon="faction.race"
                :abbreviation="faction.abbreviation"
            />
        </div>
        <div class="tags">
            <span v-for="tag in faction.tags" :key="tag" class="tag">{{
                tag
            }}</span>
        </div>
        <div class="slotlist">
            <template v-for="slot in ARMY_SLOTS" :key="slot">
                <span :style="{ color: `var(--${slot})` }">{{
                    slot.toUpperCase()
                }}</span>
                <span class="n">{{ faction.slots[slot] }}</span>
            </template>
        </div>
        <div
            v-if="faction.required_card"
            class="restype"
            style="color: var(--warn)"
        >
            <span>
                Must take exactly {{ faction.required_card.count }}
                {{ faction.required_card.category }} card
            </span>
        </div>
        <div class="restype">
            <span>{{ resources[faction.race][0] }}</span>
            <b>{{ resources[faction.race][1] }}</b>
        </div>
    </div>
</template>
