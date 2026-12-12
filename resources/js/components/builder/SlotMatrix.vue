<script setup lang="ts">
import ResourceIcon from '@/components/builder/ResourceIcon.vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { ARMY_SLOTS } from '@/types/army';

const { slots, mineralsUsed, gasUsed, limits } = useBuilder();

const colour = (slot: string): string => `var(--${slot})`;

/** One pip per slot: filled when used, dashed when it came from a building, red when over capacity. */
function pips(slot: (typeof ARMY_SLOTS)[number]): string[] {
    const s = slots.value[slot];

    return Array.from({ length: Math.max(s.total, s.used) }, (_, i) =>
        [
            'pip',
            i < s.used ? (i < s.total ? 'f' : 'x') : '',
            i >= s.faction && i < s.total ? 'b' : '',
        ].join(' '),
    );
}
</script>

<template>
    <div class="plabel">Army slots</div>
    <div class="matrix">
        <template v-for="slot in ARMY_SLOTS" :key="slot">
            <span :style="{ color: colour(slot) }">{{
                slot.toUpperCase()
            }}</span>
            <span class="pips" :style="{ color: colour(slot) }">
                <i v-for="(cls, i) in pips(slot)" :key="i" :class="cls" />
                <span
                    v-if="!pips(slot).length"
                    style="color: var(--dim); font-size: 11px"
                    >—</span
                >
            </span>
            <span
                class="cnt"
                :style="{
                    color:
                        slots[slot].used > slots[slot].total
                            ? 'var(--bad)'
                            : undefined,
                }"
            >
                {{ slots[slot].used }}/{{ slots[slot].total }}
            </span>
        </template>
    </div>
    <div class="legend">
        <span><i class="pip" style="color: var(--sc-muted)" />faction</span>
        <span><i class="pip b" style="color: var(--sc-muted)" />building</span>
        <span><i class="pip f" style="color: var(--sc-muted)" />used</span>
    </div>
    <div class="bars">
        <div class="bar" style="color: var(--mineral)">
            <ResourceIcon type="minerals" />
            <div class="track">
                <i
                    :style="{
                        width: `${Math.min(100, (mineralsUsed / limits.minerals) * 100)}%`,
                        background:
                            mineralsUsed > limits.minerals
                                ? 'var(--bad)'
                                : undefined,
                    }"
                />
            </div>
            <span>{{ mineralsUsed }}/{{ limits.minerals }}</span>
        </div>
        <div class="bar" style="color: var(--gas)">
            <ResourceIcon type="gas" />
            <div class="track">
                <i
                    :style="{
                        width: `${Math.min(100, (gasUsed / limits.gas) * 100)}%`,
                        background:
                            gasUsed > limits.gas ? 'var(--bad)' : undefined,
                    }"
                />
            </div>
            <span>{{ gasUsed }}/{{ limits.gas }}</span>
        </div>
    </div>
</template>
