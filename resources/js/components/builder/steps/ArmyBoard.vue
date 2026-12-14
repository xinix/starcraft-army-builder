<script setup lang="ts">
import { computed } from 'vue';
import FactionCard from '@/components/builder/cards/FactionCard.vue';
import TacticalCardTile from '@/components/builder/cards/TacticalCardTile.vue';
import UnitCardTile from '@/components/builder/cards/UnitCardTile.vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { useKeyboardLayout } from '@/composables/useKeyboardLayout';
import { tacticalCards } from '@/lib/cardArt';
import { ARMY_SLOTS } from '@/types/army';

const builder = useBuilder();
const {
    draft,
    state,
    rules,
    faction,
    gasUsed,
    mineralsUsed,
    limits,
    slots,
    unitsWithoutSlot,
    requirement,
} = builder;

/** Copies of the same card are shown as one tile; selecting it selects the last copy. */
const cardGroups = computed(() => {
    const groups = new Map<string, number[]>();

    draft.value.tactical_cards.forEach((slug, index) => {
        groups.set(slug, [...(groups.get(slug) ?? []), index]);
    });

    return [...groups.entries()].map(([slug, indexes]) => ({
        card: rules.card(slug),
        indexes,
    }));
});

const unitGroups = computed(() =>
    ARMY_SLOTS.map((slot) => ({
        slot,
        entries: draft.value.units
            .map((entry, index) => ({ entry, index }))
            .filter(({ entry }) => rules.unit(entry.unit).army_slot === slot),
    })).filter((group) => group.entries.length > 0),
);

const isSelected = (kind: 'card' | 'unit', indexes: number[]): boolean =>
    state.selection?.kind === kind && indexes.includes(state.selection.index);
const { label } = useKeyboardLayout();
</script>

<template>
    <div class="board">
        <div>
            <h2 class="sec-h">Faction</h2>
            <FactionCard :faction="faction" @click="builder.goTo('faction')" />
            <button
                type="button"
                class="card-link"
                @click="builder.viewCards(tacticalCards(faction, 'faction'))"
            >
                View card
            </button>
        </div>
        <div>
            <div
                class="sec"
                :style="{ opacity: state.step === 'recruit' ? 0.85 : 1 }"
            >
                <h2 class="sec-h">
                    Tactical cards
                    <span class="meta">
                        {{ draft.tactical_cards.length }} cards ·
                        {{ gasUsed }} / {{ limits.gas }} vespene gas
                        <template
                            v-if="
                                state.step === 'buildings' &&
                                limits.gas > gasUsed
                            "
                        >
                            · {{ limits.gas - gasUsed }} unspent is lost
                        </template>
                        <template v-if="requirement">
                            ·
                            <span
                                :style="{
                                    color: requirement.met
                                        ? 'var(--gas)'
                                        : 'var(--bad)',
                                }"
                            >
                                {{ requirement.category }} card
                                {{ requirement.have }}/{{ requirement.count }}
                            </span>
                        </template>
                    </span>
                </h2>
                <div v-if="cardGroups.length" class="row">
                    <TacticalCardTile
                        v-for="group in cardGroups"
                        :key="group.card.slug"
                        :card="group.card"
                        :copies="group.indexes.length"
                        :selected="isSelected('card', group.indexes)"
                        @click="
                            builder.select({
                                kind: 'card',
                                index: group.indexes.at(-1)!,
                            })
                        "
                    />
                </div>
                <div v-else class="hint">
                    No buildings yet.
                    <span class="kb-only"
                        >Press a hotkey on the command card (<kbd>{{
                            label(0)
                        }}</kbd>
                        <kbd>{{ label(1) }}</kbd> <kbd>{{ label(2) }}</kbd> …)
                        to add a tactical card.</span
                    >
                    <span class="touch-only"
                        >Tap a command to add a tactical card.</span
                    >
                    Each costs vespene gas and opens extra army slots.
                </div>
            </div>

            <div
                class="sec"
                :style="{ opacity: state.step === 'buildings' ? 0.6 : 1 }"
            >
                <h2 class="sec-h">
                    Units
                    <span class="meta">
                        {{ draft.units.length }} units · {{ mineralsUsed }} /
                        {{ limits.minerals }} minerals
                    </span>
                </h2>
                <template v-if="unitGroups.length">
                    <div
                        v-for="group in unitGroups"
                        :key="group.slot"
                        class="unitgroup"
                    >
                        <h4 :style="{ color: `var(--${group.slot})` }">
                            <i
                                :style="{ background: `var(--${group.slot})` }"
                            />{{ group.slot }}
                            <span
                                style="color: var(--sc-muted); font-weight: 600"
                            >
                                {{ slots[group.slot].used }} /
                                {{ slots[group.slot].total }} slots
                            </span>
                        </h4>
                        <div class="row">
                            <UnitCardTile
                                v-for="{ entry, index } in group.entries"
                                :key="index"
                                :entry="entry"
                                :selected="isSelected('unit', [index])"
                                :without-slot="unitsWithoutSlot.has(index)"
                                @click="builder.select({ kind: 'unit', index })"
                            />
                        </div>
                    </div>
                </template>
                <div v-else class="hint">
                    <template v-if="state.step === 'recruit'">
                        No units yet.
                        <span class="kb-only"
                            >Press a unit hotkey to recruit it. Select a unit
                            (<kbd>Tab</kbd>) to change models and buy
                            upgrades.</span
                        >
                        <span class="touch-only"
                            >Tap a unit command to recruit it. Tap a unit on the
                            board to change models and buy upgrades.</span
                        >
                    </template>
                    <template v-else
                        >Units are recruited in step 3<span class="kb-only">
                            (<kbd>F3</kbd>)</span
                        >.</template
                    >
                </div>
            </div>
        </div>
    </div>
</template>
