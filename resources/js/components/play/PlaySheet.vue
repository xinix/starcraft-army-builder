<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { usePlayMode } from '@/composables/usePlay';
import { cardThumb, unitCards } from '@/lib/cardArt';
import { payingCards } from '@/lib/play/game';
import { costAmount } from '@/lib/play/roster';

/** The windows over the game: paying for an ability, a printed card, the menu and the result. */
defineProps<{ backUrl: string }>();

const play = usePlayMode();
const { ui, game, table, online } = play;

const sheet = computed(() => ui.sheet);

// ── Paying ──────────────────────────────────────────────────────────────

const picked = ref<string[]>([]);
const discount = ref(false);
/** For an "X" cost the player decides how much to spend. */
const amount = ref(1);
const face = ref(0);

watch(sheet, () => {
    picked.value = [];
    discount.value = false;
    amount.value = 1;
    face.value = 0;
});

const pay = computed(() => (sheet.value?.kind === 'pay' ? sheet.value : null));
const resource = computed(() => table.value.roster.resourceName);
const anyAmount = computed(
    () => costAmount(pay.value?.ability.cost ?? null) === 'X',
);
const price = computed(() => {
    const cost = costAmount(pay.value?.ability.cost ?? null);

    return Math.max(
        0,
        (cost === 'X' ? amount.value : cost) - (discount.value ? 1 : 0),
    );
});
const cards = computed(() =>
    game.value ? payingCards(game.value, table.value) : [],
);
const paid = computed(() =>
    cards.value
        .filter((card) => picked.value.includes(card.id))
        .reduce((sum, card) => sum + card.resource, 0),
);

function pick(id: string): void {
    picked.value = picked.value.includes(id)
        ? picked.value.filter((card) => card !== id)
        : [...picked.value, id];
}

/** Cards that aren't needed for the price stay ready. */
const tooMany = computed(() =>
    cards.value.some(
        (card) =>
            picked.value.includes(card.id) &&
            paid.value - card.resource >= price.value,
    ),
);

// ── Printed card ────────────────────────────────────────────────────────

const printed = computed(() => {
    const s = sheet.value;

    return s?.kind === 'card'
        ? unitCards(s).flatMap((card) =>
              card.faces.map((f) => ({ ...f, card: card.name })),
          )
        : [];
});

const title = computed(() => {
    const s = sheet.value;

    switch (s?.kind) {
        case 'pay':
            return `${s.ability.name}, ${s.unit.name}`;
        case 'card':
            return s.name;
        case 'result':
            return 'Game over';
        default:
            return 'Menu';
    }
});

const resultText = computed(() => {
    const result = game.value?.result;

    if (!result) {
        return '';
    }

    const { you, opponent } = game.value!.points;

    return result.winner === null
        ? `It is a draw, ${you} VP each.`
        : `${result.winner === 'you' ? 'You win' : 'Your opponent wins'} ${Math.max(you, opponent)} to ${Math.min(you, opponent)}.`;
});
</script>

<template>
    <div
        v-if="sheet"
        class="dialog-backdrop pm-backdrop"
        @click.self="play.closeSheet()"
    >
        <div
            class="dialog pm-sheet"
            :class="sheet.kind"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pm-sheet-title"
        >
            <h2 id="pm-sheet-title" class="pm-title">{{ title }}</h2>

            <template v-if="pay">
                <p>
                    Choose cards to exhaust for {{ price }} {{ resource }}. An
                    exhausted card can’t use its own abilities until the round
                    ends.
                </p>
                <div v-if="anyAmount" class="pm-tally">
                    <span>{{ resource }} to spend</span>
                    <button
                        type="button"
                        class="pm-btn"
                        :disabled="amount <= 1"
                        aria-label="Spend less"
                        @click="amount--"
                    >
                        −
                    </button>
                    <output>{{ amount }}</output>
                    <button
                        type="button"
                        class="pm-btn"
                        aria-label="Spend more"
                        @click="amount++"
                    >
                        +
                    </button>
                </div>
                <button
                    v-for="card in cards"
                    :key="card.id"
                    type="button"
                    class="pm-frame pm-pay-card"
                    :class="{ on: picked.includes(card.id) }"
                    :aria-pressed="picked.includes(card.id)"
                    @click="pick(card.id)"
                >
                    <img :src="cardThumb(card.slug)" alt="" />
                    <span
                        ><b>{{ card.name }}</b>Gives {{ card.resource }}
                        {{ resource }}</span
                    >
                </button>
                <button
                    type="button"
                    class="pm-btn"
                    :class="{ on: discount }"
                    :aria-pressed="discount"
                    @click="discount = !discount"
                >
                    Another ability lowers the cost by 1
                </button>
                <p v-if="tooMany" class="pm-warning">
                    You picked more than you need. What is left over is lost.
                </p>
                <button
                    type="button"
                    class="pm-btn go"
                    :disabled="paid < price"
                    @click="play.useAbility(pay.unit, pay.ability, picked)"
                >
                    Use {{ pay.ability.name }}
                </button>
            </template>

            <template v-else-if="sheet.kind === 'card'">
                <div
                    v-if="printed.length > 1"
                    class="pm-choice pm-faces"
                    role="group"
                    aria-label="Card sides"
                >
                    <button
                        v-for="(side, i) in printed"
                        :key="side.src"
                        type="button"
                        class="pm-btn small"
                        :class="{ on: i === face }"
                        :aria-pressed="i === face"
                        @click="face = i"
                    >
                        {{
                            side.card === sheet.name
                                ? side.label
                                : `${side.card}, ${side.label.toLowerCase()}`
                        }}
                    </button>
                </div>
                <img
                    :src="printed[face].src"
                    :width="printed[face].width"
                    :height="printed[face].height"
                    :alt="`${printed[face].card}, ${printed[face].label.toLowerCase()} side`"
                />
                <p class="pm-small">
                    Card © Archon and Blizzard Entertainment, shown with
                    Archon’s permission.
                </p>
            </template>

            <template v-else-if="sheet.kind === 'result'">
                <p class="pm-result">{{ resultText }}</p>
                <p>{{ game?.result?.reason }}</p>
                <button
                    type="button"
                    class="pm-btn go"
                    @click="play.newSetup()"
                >
                    New game
                </button>
            </template>

            <template v-else>
                <button type="button" class="pm-btn" @click="play.newSetup()">
                    New game
                </button>
                <a v-if="online" :href="backUrl" class="pm-btn"
                    >Back to the builder</a
                >
                <p class="pm-small">
                    {{
                        online
                            ? 'Your game stays saved on this device. Open play mode again to continue.'
                            : 'The builder needs internet. Your game is saved on this device.'
                    }}
                </p>
            </template>

            <button type="button" class="pm-btn" @click="play.closeSheet()">
                {{
                    sheet.kind === 'pay'
                        ? 'Cancel'
                        : sheet.kind === 'result'
                          ? 'Look back at the game'
                          : 'Close'
                }}<kbd>Esc</kbd>
            </button>
        </div>
    </div>
</template>
