<script setup lang="ts">
import { computed } from 'vue';
import CardArt from '@/components/builder/CardArt.vue';
import ResourceIcon from '@/components/builder/ResourceIcon.vue';
import { cardThumb } from '@/lib/cardArt';
import { ARMY_SLOTS } from '@/types/army';
import type { TacticalCard } from '@/types/army';

const props = defineProps<{
    card: TacticalCard;
    copies: number;
    selected?: boolean;
}>();

const gains = computed(() =>
    ARMY_SLOTS.filter((slot) => props.card.slots[slot] > 0),
);
</script>

<template>
    <div class="card tcard" :class="{ sel: selected }">
        <span v-if="copies > 1" class="qty">×{{ copies }}</span>
        <div class="cat">
            {{ card.category }} card
            <template v-if="card.is_unique">
                · <span style="color: var(--warn)">Unique</span>
            </template>
        </div>
        <div class="ttl" style="font-size: 14px">{{ card.name }}</div>
        <div class="art">
            <CardArt
                :src="cardThumb(card.slug)"
                icon="building"
                :abbreviation="card.abbreviation"
            />
        </div>
        <div class="cost">
            <ResourceIcon type="gas" />{{ card.gas_cost }}
            <span
                v-if="copies > 1"
                style="color: var(--sc-muted); font-size: 11px"
                >({{ card.gas_cost * copies }})</span
            >
        </div>
        <div class="gain">
            <span
                v-for="slot in gains"
                :key="slot"
                :style="{ color: `var(--${slot})` }"
            >
                +{{ card.slots[slot] }} {{ slot.toUpperCase() }}
            </span>
            <span v-if="!gains.length" class="none"
                >No slots · ability only</span
            >
        </div>
    </div>
</template>
