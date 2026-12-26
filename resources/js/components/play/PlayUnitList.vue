<script setup lang="ts">
import { computed } from 'vue';
import PlayMarkerPrompt from '@/components/play/PlayMarkerPrompt.vue';
import { usePlayMode } from '@/composables/usePlay';
import { unitPortrait } from '@/lib/cardArt';
import { currentSupply, GAME_PHASES, SCORING } from '@/lib/play/game';
import type { PlayUnit } from '@/lib/play/roster';

/** Every unit with what matters in the phase on screen; tokens the army can bring on come last. */
const play = usePlayMode();
const { game, table, ui } = play;

const phase = computed(() => GAME_PHASES[ui.view]);

function row(unit: PlayUnit) {
    const state = game.value!.units[unit.id];
    const { stats, phases } = unit.card;
    const live = state.at === 'table';
    const section = phases.find((p) => p.phase === phase.value);
    const reactions =
        phases
            .find((p) => p.phase === 'Any')
            ?.abilities.filter((ability) => ability.type === 'Reaction') ?? [];
    const scoring = ui.view === SCORING;

    return {
        unit,
        live,
        button: play.unitButton(unit),
        count:
            state.at === 'destroyed'
                ? 'No models left'
                : `${state.models} of ${unit.models} ${unit.models === 1 ? 'model' : 'models'}, supply ${currentSupply(unit, state)}`,
        damage: live && state.damage > 0 ? `${state.damage} damage` : '',
        stats:
            live && !scoring
                ? [
                      ['Speed', stats.speed],
                      ['Armour', stats.armour],
                      ['Evade', stats.evade],
                      ...(unit.shield ? [['Shield', stats.shield]] : []),
                      ['HP', stats.hit_points],
                  ]
                : [],
        weapons: live && !scoring ? (section?.weapons ?? []) : [],
        abilities:
            live && !scoring
                ? [...(section?.abilities ?? []), ...reactions].map(
                      (ability) => ({
                          ...ability,
                          used: [...state.used, ...state.usedOnce].some((key) =>
                              key.endsWith(`|${ability.name}`),
                          ),
                      }),
                  )
                : [],
    };
}

const groups = computed(() => {
    const { units } = table.value.roster;

    return [
        {
            title: '',
            rows: units.filter((unit) => !unit.token).map(row),
        },
        {
            title: 'Set during the game',
            rows: units.filter((unit) => unit.token).map(row),
        },
    ].filter((group) => group.rows.length > 0);
});
</script>

<template>
    <div v-if="game" class="pm-scroll pm-list">
        <button
            v-if="ui.view !== game.phase"
            type="button"
            class="pm-btn pm-ahead"
            @click="play.showPhase(game.phase)"
        >
            Looking {{ ui.view > game.phase ? 'ahead' : 'back' }}. Return to
            {{ GAME_PHASES[game.phase] }}
        </button>

        <PlayMarkerPrompt />

        <template v-for="group in groups" :key="group.title">
            <h2 v-if="group.title" class="pm-h">{{ group.title }}</h2>

            <article
                v-for="item in group.rows"
                :key="item.unit.id"
                class="pm-frame pm-unit"
                :class="{ off: !item.live, on: ui.unit === item.unit.id }"
            >
                <div class="pm-unit-head">
                    <button
                        type="button"
                        class="pm-unit-open"
                        :aria-label="`${item.unit.name}, show all stats`"
                        @click="play.openUnit(item.unit)"
                    >
                        <img :src="unitPortrait(item.unit.slug)" alt="" />
                        <span>
                            <b>{{ item.unit.name }}</b>
                            <span v-if="item.unit.token && !item.live"
                                >From {{ item.unit.source }}</span
                            >
                            <span v-else
                                >{{ item.count
                                }}<em v-if="item.damage"
                                    >, {{ item.damage }}</em
                                ></span
                            >
                        </span>
                    </button>
                    <button
                        type="button"
                        class="pm-btn pm-unit-act"
                        :class="item.button.look"
                        :disabled="!item.button.act"
                        @click="item.button.act?.()"
                    >
                        {{ item.button.label }}
                    </button>
                </div>

                <dl v-if="item.stats.length" class="pm-stats">
                    <div v-for="[label, value] in item.stats" :key="label">
                        <dd>{{ value }}</dd>
                        <dt>{{ label }}</dt>
                    </div>
                </dl>

                <div
                    v-for="(weapon, i) in item.weapons"
                    :key="i"
                    class="pm-weapon-line"
                >
                    <b
                        >{{ weapon.name
                        }}<small v-if="weapon.mode">
                            {{ weapon.mode }}</small
                        ></b
                    >
                    <span><small>RNG</small> {{ weapon.range }}</span>
                    <span><small>RoA</small> {{ weapon.roa }}</span>
                    <span><small>Hit</small> {{ weapon.hit }}</span>
                </div>

                <div v-if="item.abilities.length" class="pm-tags">
                    <span
                        v-for="ability in item.abilities"
                        :key="ability.name"
                        class="pm-tag"
                        :class="[
                            ability.type?.toLowerCase(),
                            { used: ability.used },
                        ]"
                        >{{ ability.name
                        }}<template v-if="ability.cost"
                            >, {{ ability.cost }}</template
                        ></span
                    >
                </div>
            </article>
        </template>
    </div>
</template>
