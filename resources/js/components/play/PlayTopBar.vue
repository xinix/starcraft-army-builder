<script setup lang="ts">
import { computed } from 'vue';
import { usePlayMode } from '@/composables/usePlay';
import { GAME_PHASES, readyCards } from '@/lib/play/game';

const play = usePlayMode();
const { game, table, ui, supply, online, notStored, canUndo } = play;

const cards = computed(() => ({
    ready: readyCards(game.value!, table.value).length,
    total: table.value.roster.cards.filter((card) => card.exhaustible).length,
}));
const first = computed(
    () =>
        ({ you: 'You', opponent: 'Opponent', 'roll-off': 'Roll off' })[
            game.value!.first
        ],
);

const flipFirst = () =>
    play.change((g) => (g.first = g.first === 'you' ? 'opponent' : 'you'));
</script>

<template>
    <header v-if="game" class="pm-top">
        <div class="pm-top-main">
            <div class="pm-round">
                <span
                    >Round {{ game.round }} of
                    {{ table.side.game_length }}</span
                >
                <span class="pm-pips" aria-hidden="true">
                    <i
                        v-for="round in table.side.game_length"
                        :key="round"
                        :class="{ on: round <= game.round }"
                    />
                </span>
            </div>

            <button
                type="button"
                class="pm-vp"
                :aria-label="`Victory points: you ${game.points.you}, opponent ${game.points.opponent}. Open scoring`"
                @click="play.showTab('score')"
            >
                <span class="you"><b>{{ game.points.you }}</b>You</span>
                <span class="pm-muted">VP</span>
                <span class="opponent"
                    ><b>{{ game.points.opponent }}</b>Opponent</span
                >
            </button>

            <div class="pm-top-buttons">
                <button
                    type="button"
                    class="pm-btn small"
                    :disabled="!canUndo"
                    @click="play.undo()"
                >
                    Undo<kbd>Z</kbd>
                </button>
                <button
                    type="button"
                    class="pm-btn small"
                    aria-label="Menu"
                    @click="ui.sheet = { kind: 'menu' }"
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
                        <path d="M2 4h14M2 9h14M2 14h14" />
                    </svg>
                </button>
            </div>
        </div>

        <div class="pm-top-facts">
            <span
                >Supply
                <b
                    :class="{
                        over: supply.pool !== null && supply.used > supply.pool,
                    }"
                    >{{ supply.used }}/{{ supply.pool ?? '∞' }}</b
                ></span
            >
            <span
                >{{ table.roster.resourceName }} cards ready
                <b class="ready">{{ cards.ready }}/{{ cards.total }}</b></span
            >
            <button type="button" @click="flipFirst">
                First: <b :class="game.first">{{ first }}</b>
            </button>
        </div>

        <p v-if="notStored" class="pm-warning" role="alert">
            This browser can’t save your game. Keep this page open.
        </p>
        <p v-else-if="!online" class="pm-warning" role="status">
            Offline. Your game is saved on this device.
        </p>

        <div class="pm-phases" role="group" aria-label="Phases">
            <button
                v-for="(phase, i) in GAME_PHASES"
                :key="phase"
                type="button"
                :class="{
                    now: i === game.phase,
                    on: i === ui.view,
                    past: i < game.phase,
                }"
                :aria-current="i === game.phase ? 'step' : undefined"
                :aria-pressed="i === ui.view"
                @click="play.showPhase(i)"
            >
                {{ phase }}<kbd>{{ i + 1 }}</kbd>
            </button>
        </div>
    </header>
</template>
