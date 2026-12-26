<script setup lang="ts">
import { computed } from 'vue';
import PlayAbility from '@/components/play/PlayAbility.vue';
import { usePlayMode } from '@/composables/usePlay';
import { unitPortrait } from '@/lib/cardArt';
import {
    COMBAT,
    currentSupply,
    GAME_PHASES,
    modelCapacity,
    nextSupplyDrop,
    respawnRaisesSupply,
} from '@/lib/play/game';

/** Everything on one unit's card, the phase on screen first, plus its damage. */
const play = usePlayMode();
const { game, ui, selected } = play;

const unit = computed(() => selected.value!);
const state = computed(() => game.value!.units[unit.value.id]);
const onTable = computed(() => state.value.at === 'table');

const stats = computed(() => {
    const { stats: s } = unit.value.card;

    return [
        ['Speed', s.speed],
        ['Armour', s.armour],
        ['Evade', s.evade],
        ...(unit.value.shield ? [['Shield', s.shield]] : []),
        ['Hit points', s.hit_points],
        ['Size', s.size],
    ];
});

/** One bar per model, filled with the hit points it has left; the front model takes the damage. */
const bars = computed(() =>
    Array.from({ length: unit.value.models }, (_, i) => {
        if (i >= state.value.models) {
            return 0;
        }

        if (i < state.value.models - 1) {
            return 1;
        }

        const capacity = modelCapacity(unit.value, state.value);

        return Math.max(0, capacity - state.value.damage) / capacity;
    }),
);

const supplyText = computed(() => {
    const drop = nextSupplyDrop(unit.value, state.value);
    const now = `Supply ${currentSupply(unit.value, state.value)}`;

    return drop
        ? `${now}, ${drop.supply} at ${drop.models} ${drop.models === 1 ? 'model' : 'models'}`
        : now;
});

const phases = computed(() => {
    const current = GAME_PHASES[ui.view];
    const rank = (phase: string) =>
        phase === current ? 0 : phase === 'Any' ? 1 : 2;

    return unit.value.card.phases
        .map((section) => ({
            ...section,
            current: section.phase === current,
            weapons: section.weapons.map((weapon) => ({
                ...weapon,
                extra: [
                    weapon.mode,
                    weapon.upgrade && weapon.upgrade !== weapon.name
                        ? weapon.upgrade
                        : null,
                    weapon.replaces
                        ? `specialist, for ${weapon.replaces}`
                        : null,
                ]
                    .filter(Boolean)
                    .join(', '),
            })),
        }))
        .sort((a, b) => rank(a.phase) - rank(b.phase));
});
</script>

<template>
    <div class="pm-pane">
        <nav class="pm-unit-nav" aria-label="Units">
            <button
                type="button"
                class="pm-btn pm-phone-only"
                @click="ui.unitOpen = false"
            >
                Back to units
            </button>
            <button
                type="button"
                class="pm-btn"
                aria-label="Previous unit"
                @click="play.stepUnit(-1)"
            >
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    aria-hidden="true"
                >
                    <path d="M12 3 5 9l7 6" />
                </svg>
            </button>
            <button
                type="button"
                class="pm-btn"
                aria-label="Next unit"
                @click="play.stepUnit(1)"
            >
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    aria-hidden="true"
                >
                    <path d="m6 3 7 6-7 6" />
                </svg>
            </button>
        </nav>

        <div :key="unit.id" class="pm-scroll">
            <div class="pm-column pm-detail">
                <header class="pm-detail-head">
                    <img :src="unitPortrait(unit.slug)" alt="" />
                    <div>
                        <h1 class="pm-title">{{ unit.name }}</h1>
                        <p class="pm-muted">
                            {{ unit.card.combat_tags.join(', ') }}
                        </p>
                        <button
                            type="button"
                            class="pm-link"
                            @click="
                                ui.sheet = {
                                    kind: 'card',
                                    slug: unit.slug,
                                    name: unit.card.name,
                                    unit: true,
                                }
                            "
                        >
                            Show printed card<kbd>I</kbd>
                        </button>
                    </div>
                </header>

                <dl class="pm-stats big">
                    <div v-for="[label, value] in stats" :key="label">
                        <dd>{{ value }}</dd>
                        <dt>{{ label }}</dt>
                    </div>
                </dl>

                <section class="pm-frame pm-health">
                    <div class="pm-health-text">
                        <b
                            >{{ state.models }} of {{ unit.models }}
                            {{ unit.models === 1 ? 'model' : 'models'
                            }}<template v-if="state.damage"
                                >, {{ state.damage }} damage</template
                            ></b
                        >
                        <span>{{ supplyText }}</span>
                    </div>
                    <p v-if="unit.shield" class="pm-shield">
                        {{
                            state.shielded
                                ? `Shielded, until more than ${unit.shield} damage`
                                : 'Not shielded any more'
                        }}
                    </p>
                    <div class="pm-bars" aria-hidden="true">
                        <i
                            v-for="(left, i) in bars"
                            :key="i"
                            :style="{ '--left': `${left * 100}%` }"
                            :class="{ low: left <= 0.34, mid: left <= 0.67 }"
                        />
                    </div>
                    <div class="pm-health-buttons">
                        <button
                            type="button"
                            class="pm-btn"
                            :disabled="!onTable"
                            @click="play.damage(unit, 1)"
                        >
                            Damage 1
                        </button>
                        <button
                            type="button"
                            class="pm-btn"
                            :disabled="!onTable"
                            @click="play.loseModel(unit)"
                        >
                            Lose 1 model
                        </button>
                        <button
                            type="button"
                            class="pm-btn"
                            :disabled="!onTable || state.damage === 0"
                            @click="play.heal(unit, 1)"
                        >
                            Heal 1
                        </button>
                        <button
                            v-if="unit.models > 1 || state.at === 'destroyed'"
                            type="button"
                            class="pm-btn"
                            :disabled="
                                state.at === 'reserve' ||
                                state.models === unit.models
                            "
                            @click="play.returnModel(unit)"
                        >
                            Return 1 model
                        </button>
                        <button
                            v-if="onTable"
                            type="button"
                            class="pm-btn"
                            @click="play.takeOff(unit)"
                        >
                            {{ unit.token ? 'Remove' : 'To Reserves' }}
                        </button>
                        <button
                            v-if="
                                onTable &&
                                game!.phase === COMBAT &&
                                !unit.structure
                            "
                            type="button"
                            class="pm-btn"
                            :class="{ on: state.engaged }"
                            :aria-pressed="state.engaged"
                            @click="play.setEngaged(unit, !state.engaged)"
                        >
                            Engaged
                        </button>
                    </div>
                    <p
                        v-if="
                            state.at !== 'reserve' &&
                            state.models < unit.models &&
                            respawnRaisesSupply(unit, state)
                        "
                        class="pm-small"
                    >
                        Respawn can’t bring back the next model, because it
                        would raise the supply. Return 1 model only corrects a
                        mistake here.
                    </p>
                </section>

                <section
                    v-for="section in phases"
                    :key="section.phase"
                    class="pm-phase"
                    :class="{ current: section.current }"
                >
                    <h2 class="pm-h">{{ section.phase }} phase</h2>

                    <div
                        v-for="(weapon, i) in section.weapons"
                        :key="i"
                        class="pm-frame pm-weapon"
                    >
                        <h3>
                            {{ weapon.name }}
                            <small v-if="weapon.extra">{{
                                weapon.extra
                            }}</small>
                        </h3>
                        <dl class="pm-stats">
                            <div>
                                <dd>{{ weapon.range }}</dd>
                                <dt>Range</dt>
                            </div>
                            <div>
                                <dd>{{ weapon.roa }}</dd>
                                <dt>RoA</dt>
                            </div>
                            <div>
                                <dd>{{ weapon.hit }}</dd>
                                <dt>Hit</dt>
                            </div>
                            <div>
                                <dd>{{ weapon.damage }}</dd>
                                <dt>Damage</dt>
                            </div>
                        </dl>
                        <p>
                            <small>Target</small> {{ weapon.target }}
                            <small>Surge</small>
                            {{
                                weapon.surge === '-'
                                    ? 'None'
                                    : `${weapon.surge} ${weapon.surge_dice}`
                            }}
                        </p>
                        <p v-if="weapon.keywords" class="pm-keywords">
                            {{ weapon.keywords }}
                        </p>
                    </div>

                    <PlayAbility
                        v-for="ability in section.abilities"
                        :key="ability.name"
                        :ability="{ ...ability, phase: section.phase }"
                        :unit="unit"
                    />
                </section>
            </div>
        </div>
    </div>
</template>
