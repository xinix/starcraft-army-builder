<script setup lang="ts">
import { computed } from 'vue';
import CardArt from '@/components/builder/CardArt.vue';
import ResourceIcon from '@/components/builder/ResourceIcon.vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { unitPortrait } from '@/lib/cardArt';
import type { DraftUnit } from '@/types/army';

const props = defineProps<{
    entry: DraftUnit;
    selected?: boolean;
    withoutSlot?: boolean;
}>();

const { rules } = useBuilder();

const unit = computed(() => rules.unit(props.entry.unit));
const composition = computed(() => rules.composition(props.entry)!);
const upgrades = computed(() =>
    unit.value.upgrades.filter((u) => props.entry.upgrades.includes(u.id)),
);
</script>

<template>
    <div class="card ucard" :class="{ sel: selected, bad: withoutSlot }">
        <div class="top">
            <div class="art">
                <CardArt
                    :src="unitPortrait(unit.slug)"
                    :icon="unit.army_slot"
                    :abbreviation="unit.abbreviation"
                    portrait
                />
            </div>
            <div>
                <div class="ttl" style="font-size: 15px">{{ unit.name }}</div>
                <div class="sub" style="margin-top: 3px">
                    <span
                        class="slotbadge"
                        :style="{ background: `var(--${unit.army_slot})` }"
                    >
                        {{ unit.army_slot.toUpperCase() }}
                        {{ composition.supply }}
                    </span>
                    <span
                        v-if="unit.is_unique"
                        style="color: var(--warn); font-weight: 700"
                    >
                        UNIQUE</span
                    >
                </div>
            </div>
        </div>
        <dl class="stats">
            <dt>MODELS</dt>
            <dd>{{ composition.models }}</dd>
            <dt>SUPPLY</dt>
            <dd>{{ composition.supply }}</dd>
            <dt>UPGRADES</dt>
            <dd>{{ upgrades.length }}</dd>
        </dl>
        <div class="upg">
            <span v-for="upgrade in upgrades" :key="upgrade.id">{{
                upgrade.name
            }}</span>
        </div>
        <div class="price">
            <span>
                <span
                    v-if="withoutSlot"
                    style="
                        color: var(--bad);
                        font-family: var(--font);
                        font-size: 12px;
                    "
                    >NO SLOT</span
                >
            </span>
            <span
                ><ResourceIcon type="minerals" />
                {{ rules.unitCost(entry) }}</span
            >
        </div>
    </div>
</template>
