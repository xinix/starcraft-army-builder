<script setup lang="ts">
import { computed } from 'vue';
import PlayMarkerPrompt from '@/components/play/PlayMarkerPrompt.vue';
import { usePlayMode } from '@/composables/usePlay';
import {
    isFinalRound,
    markerActive,
    markerColour,
    markerNumbersOf,
    markerWorth,
    ownSupplyLost,
    scoringOf,
    WIPE_OUT_VP,
} from '@/lib/play/game';
import type { Game, Side } from '@/lib/play/game';

const play = usePlayMode();
const { game, table, points } = play;

const scoring = computed(() => scoringOf(game.value!));
const last = computed(() => isFinalRound(game.value!, table.value));
const OWNERS: [Side | null, string][] = [
    ['you', 'You'],
    [null, 'Nobody'],
    ['opponent', 'Opponent'],
];

const markers = computed(() => {
    const g = game.value!;

    return markerNumbersOf(g).map((number) => {
        const state = g.markers[number];
        const colour = markerColour(number);
        const you = markerWorth(g, number, 'you');
        const opponent = markerWorth(g, number, 'opponent');
        const active = markerActive(g, number);
        const { activation, claims } = scoring.value;
        let worth: string;

        if (activation) {
            worth = state.removed
                ? 'Scored and off the table'
                : active
                  ? `Came on in round ${state.activated}, worth ${state.activated} VP`
                  : 'Not on yet';
        } else if (claims) {
            worth =
                colour === 'neutral'
                    ? 'Who has claimed it'
                    : `${claims.unclaimed} VP at the end for ${colour === g.colour ? 'you' : 'them'}, if the enemy has not claimed it`;
        } else if (you === opponent) {
            worth = you ? `${you} VP` : 'No VP for control this round';
        } else {
            worth = `${you} VP for you, ${opponent} VP for them`;
        }

        const side =
            colour === 'neutral'
                ? 'Neutral'
                : colour === g.colour
                  ? 'Your colour'
                  : 'Their colour';

        return { number, state, colour, active, text: `${side}. ${worth}.` };
    });
});

type Count = 'enemySupply' | 'ownSupply' | 'you' | 'opponent';

const tallies = computed(() => {
    const g = game.value!;
    const { tally } = scoring.value;
    const vp = tally ? `${tally.worth} VP each` : '';

    return [
        {
            key: 'enemySupply' as Count,
            label: 'Enemy supply destroyed',
            note: '1 VP each for you',
            value: g.counts.enemySupply,
        },
        {
            key: 'ownSupply' as Count,
            label: 'Your supply destroyed',
            note: 'Counted from your units',
            value: ownSupplyLost(g, table.value),
        },
        ...(tally && (last.value || !tally.finalRound)
            ? [
                  {
                      key: 'you' as Count,
                      label: tally.you,
                      note: vp,
                      value: g.counts.you,
                  },
                  {
                      key: 'opponent' as Count,
                      label: tally.opponent,
                      note: vp,
                      value: g.counts.opponent,
                  },
              ]
            : []),
    ];
});

const count = (key: Count, by: number) =>
    play.change((g: Game) => (g.counts[key] += by));

const setOwner = (marker: number, owner: Side | null) =>
    play.change((g) => (g.markers[marker].owner = owner));

const cycleSabotage = (marker: number) =>
    play.change((g) => {
        const state = g.markers[marker];
        state.sabotage = (state.sabotage % 3) + 1;
    });

const total = computed(() => {
    const g = game.value!;
    const open = g.result ? { you: 0, opponent: 0 } : points.value;

    return {
        you: g.points.you + open.you,
        opponent: g.points.opponent + open.opponent,
    };
});
</script>

<template>
    <div v-if="game" class="pm-scroll pm-score">
        <div class="pm-column">
            <PlayMarkerPrompt />

            <section>
                <h2 class="pm-h">Mission markers</h2>
                <div
                    v-for="marker in markers"
                    :key="marker.number"
                    class="pm-frame pm-marker"
                    :class="[marker.colour, { off: !marker.active }]"
                >
                    <p><b>{{ marker.number }}</b>{{ marker.text }}</p>
                    <button
                        v-if="scoring.sabotage"
                        type="button"
                        class="pm-btn small"
                        @click="cycleSabotage(marker.number)"
                    >
                        Sabotage level {{ marker.state.sabotage }}, tap to
                        change
                    </button>
                    <div
                        v-if="marker.active"
                        class="pm-choice"
                        role="group"
                        :aria-label="`Who controls marker ${marker.number}`"
                    >
                        <button
                            v-for="[owner, label] in OWNERS"
                            :key="label"
                            type="button"
                            class="pm-btn small"
                            :class="{ on: marker.state.owner === owner }"
                            :aria-pressed="marker.state.owner === owner"
                            @click="setOwner(marker.number, owner)"
                        >
                            {{ label }}
                        </button>
                    </div>
                </div>
                <p v-if="scoring.note" class="pm-small">{{ scoring.note }}</p>
            </section>

            <section>
                <h2 class="pm-h">This round</h2>
                <div v-for="tally in tallies" :key="tally.key" class="pm-tally">
                    <span
                        >{{ tally.label }}<small>{{ tally.note }}</small></span
                    >
                    <button
                        type="button"
                        class="pm-btn"
                        :disabled="tally.value === 0"
                        :aria-label="`Less: ${tally.label}`"
                        @click="count(tally.key, -1)"
                    >
                        −
                    </button>
                    <output>{{ tally.value }}</output>
                    <button
                        type="button"
                        class="pm-btn"
                        :aria-label="`More: ${tally.label}`"
                        @click="count(tally.key, 1)"
                    >
                        +
                    </button>
                </div>
                <button
                    type="button"
                    class="pm-btn small"
                    :class="{ on: game.counts.enemyWiped }"
                    :aria-pressed="game.counts.enemyWiped"
                    @click="
                        play.change(
                            (g) => (g.counts.enemyWiped = !g.counts.enemyWiped),
                        )
                    "
                >
                    Opponent has no units left, +{{ WIPE_OUT_VP }} VP
                </button>
            </section>

            <table class="pm-table">
                <thead>
                    <tr>
                        <th scope="col">Victory points</th>
                        <th scope="col">You</th>
                        <th scope="col">Opponent</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="(round, i) in game.history" :key="i">
                        <th scope="row">Round {{ i + 1 }}</th>
                        <td>{{ round.you }}</td>
                        <td>{{ round.opponent }}</td>
                    </tr>
                    <tr v-if="!game.result" class="open">
                        <th scope="row">Round {{ game.round }} so far</th>
                        <td>+{{ points.you }}</td>
                        <td>+{{ points.opponent }}</td>
                    </tr>
                    <tr class="total">
                        <th scope="row">Total</th>
                        <td>{{ total.you }}</td>
                        <td>{{ total.opponent }}</td>
                    </tr>
                </tbody>
            </table>
            <p class="pm-small">
                {{
                    table.side.instant_win_lead === null
                        ? 'This scenario has no early win on VP.'
                        : `A lead of ${table.side.instant_win_lead} VP at the end of a round wins the game at once.`
                }}
            </p>
        </div>
    </div>
</template>
