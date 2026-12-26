<script setup lang="ts">
import { computed } from 'vue';
import PlayAbility from '@/components/play/PlayAbility.vue';
import { usePlayMode } from '@/composables/usePlay';
import { cardThumb, unitPortrait } from '@/lib/cardArt';
import { GAME_PHASES, readyCard } from '@/lib/play/game';
import type { PlayCard, PlayUnit } from '@/lib/play/roster';
import type { CardAbility } from '@/types/army';

/** What the army can do in the phase on screen: the faction and its buildings first, then each unit on the table. */
const play = usePlayMode();
const { game, table, ui } = play;

const FILTERS = ['All', 'Active', 'Reaction', 'Passive'] as const;

type Group = {
    id: string;
    name: string;
    image: string;
    note: string;
    ready: boolean;
    abilities: CardAbility[];
    unit?: PlayUnit;
    card?: PlayCard;
};

const shown = (ability: CardAbility): boolean =>
    [null, 'Any', GAME_PHASES[ui.view]].includes(ability.phase) &&
    (ui.filter === 'All' || ability.type === ui.filter);

const groups = computed<Group[]>(() => {
    const { units, cards, resourceName } = table.value.roster;

    return [
        ...cards.map((card) => {
            const exhausted = game.value!.exhausted.includes(card.id);

            return {
                id: card.id,
                name: card.name,
                image: cardThumb(card.slug),
                note: !card.exhaustible
                    ? 'Always on'
                    : exhausted
                      ? 'Exhausted until the round ends'
                      : card.resource
                        ? `Ready, gives ${card.resource} ${resourceName}`
                        : 'Ready',
                ready: !exhausted,
                abilities: card.abilities,
                card,
            };
        }),
        ...units
            .filter((unit) => game.value!.units[unit.id].at === 'table')
            .map((unit) => ({
                id: unit.id,
                name: unit.name,
                image: unitPortrait(unit.slug),
                note: `${game.value!.units[unit.id].models} of ${unit.models} ${unit.models === 1 ? 'model' : 'models'}`,
                ready: true,
                abilities: unit.card.phases.flatMap(({ phase, abilities }) =>
                    abilities.map((ability) => ({ ...ability, phase })),
                ),
                unit,
            })),
    ]
        .map((group) => ({
            ...group,
            abilities: group.abilities.filter(shown),
        }))
        .filter(
            // An exhausted card stays in sight, because some abilities make it ready again.
            (group) =>
                group.abilities.length > 0 ||
                ('card' in group && !group.ready && ui.filter === 'All'),
        );
});
</script>

<template>
    <div class="pm-scroll">
        <div class="pm-column">
            <div class="pm-choice" role="group" aria-label="Kind of ability">
                <button
                    v-for="filter in FILTERS"
                    :key="filter"
                    type="button"
                    class="pm-btn small"
                    :class="{ on: ui.filter === filter }"
                    :aria-pressed="ui.filter === filter"
                    @click="ui.filter = filter"
                >
                    {{ filter }}
                </button>
            </div>

            <section v-for="group in groups" :key="group.id" class="pm-group">
                <header :class="{ spent: !group.ready, card: group.card }">
                    <img :src="group.image" alt="" />
                    <h2>
                        {{ group.name }}
                        <span>{{ group.note }}</span>
                    </h2>
                    <button
                        v-if="group.card && !group.ready"
                        type="button"
                        class="pm-btn small"
                        @click="play.change((g) => readyCard(g, group.card!))"
                    >
                        Make ready
                    </button>
                </header>
                <PlayAbility
                    v-for="ability in group.abilities"
                    :key="`${ability.phase}${ability.name}`"
                    :ability="ability"
                    :unit="group.unit"
                    :card="group.card"
                />
            </section>

            <p v-if="!groups.length" class="pm-muted">
                No abilities here for this phase. Try another filter or phase.
            </p>
        </div>
    </div>
</template>
