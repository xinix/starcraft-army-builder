<script setup lang="ts">
import { computed } from 'vue';
import GameIcon from '@/components/builder/GameIcon.vue';
import FactionCard from '@/components/builder/cards/FactionCard.vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { useKeyboardLayout } from '@/composables/useKeyboardLayout';
import { RACES } from '@/types/army';
import type { EngagementScale } from '@/types/army';

const builder = useBuilder();
const { catalog, draft, race } = builder;

const blurbs = {
    terran: 'Exiled humans. Versatile, armoured, adaptable.',
    zerg: 'The Swarm. Cheap bodies, relentless numbers.',
    protoss: 'Ancient psionic warriors. Few, but elite.',
} as const;

const factions = computed(() =>
    catalog.factions.filter((f) => f.race === race.value),
);
const { label } = useKeyboardLayout();

/** Races sit on the top row of the command card, factions on the middle row, scales on the bottom row. */
const factionKeys = computed(() => factions.value.map((_, i) => label(5 + i)));
const scales = Object.entries(catalog.scales) as [
    EngagementScale,
    (typeof catalog.scales)[EngagementScale],
][];
const cm = (inches: number): number => Math.round(inches * 2.54);
</script>

<template>
    <div class="sec">
        <h2 class="sec-h">
            Select race
            <span class="meta kb-only"
                >{{ label(0) }} / {{ label(1) }} / {{ label(2) }}</span
            >
        </h2>
        <div class="races">
            <button
                v-for="(r, i) in RACES"
                :key="r"
                type="button"
                class="race"
                :class="[r[0], { on: race === r }]"
                @click="builder.setRace(r)"
            >
                <span class="key">{{ label(i) }}</span>
                <GameIcon :name="r" />
                <div class="nm">{{ r.toUpperCase() }}</div>
                <div class="ds">{{ blurbs[r] }}</div>
            </button>
        </div>
    </div>

    <div
        style="
            display: flex;
            flex-wrap: wrap;
            align-items: flex-start;
            gap: 40px;
        "
    >
        <div class="sec">
            <h2 class="sec-h">
                Faction card
                <span class="meta"
                    ><span class="kb-only"
                        >{{ factionKeys.join(' / ') }} · </span
                    >exactly one per army</span
                >
            </h2>
            <div class="row">
                <FactionCard
                    v-for="(faction, i) in factions"
                    :key="faction.slug"
                    :faction="faction"
                    :selected="draft.faction === faction.slug"
                    :hotkey="factionKeys[i]"
                    @click="builder.setFaction(faction.slug)"
                />
            </div>
            <button
                type="button"
                class="card-link"
                @click="builder.viewCards()"
            >
                View the printed faction card<span class="k">I</span>
            </button>
        </div>

        <div class="sec">
            <h2 class="sec-h">
                Engagement scale
                <span class="meta"
                    ><span class="kb-only"
                        >{{ label(10) }} / {{ label(11) }} · </span
                    >gas = 10% of minerals</span
                >
            </h2>
            <div class="scales" style="flex-direction: column">
                <button
                    v-for="([key, scale], i) in scales"
                    :key="key"
                    type="button"
                    class="scale"
                    :class="{ on: draft.scale === key }"
                    @click="builder.setScale(key)"
                >
                    <span class="key">{{ label(10 + i) }}</span>
                    <div class="nm">{{ scale.name }}</div>
                    <div class="ln">
                        <span>Minerals</span
                        ><span style="color: var(--mineral)">{{
                            scale.minerals
                        }}</span>
                    </div>
                    <div class="ln">
                        <span>Vespene gas</span
                        ><span style="color: var(--gas)">{{ scale.gas }}</span>
                    </div>
                    <div class="ln">
                        <span>Battlefield</span>
                        <span>
                            {{ scale.battlefield[1] }}″ ×
                            {{ scale.battlefield[0] }}″ ({{
                                cm(scale.battlefield[1])
                            }}
                            × {{ cm(scale.battlefield[0]) }} cm)
                        </span>
                    </div>
                </button>
            </div>
        </div>
    </div>
</template>
