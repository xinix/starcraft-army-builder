<script setup lang="ts">
import { Head, Link, router } from '@inertiajs/vue3';
import { useEventListener, useStorage } from '@vueuse/core';
import { computed, nextTick, onMounted, ref } from 'vue';
import LearnDice from '@/components/learn/LearnDice.vue';
import LearnGear from '@/components/learn/LearnGear.vue';
import LearnMap from '@/components/learn/LearnMap.vue';
import LearnQuiz from '@/components/learn/LearnQuiz.vue';
import LearnTurns from '@/components/learn/LearnTurns.vue';
import { ATTACKS, playAttack } from '@/lib/learn/dice';
import { DUO, isMode, MODES, nameSides, playerName } from '@/lib/learn/duo';
import type { Mode } from '@/lib/learn/duo';
import {
    CHAPTERS,
    chapterStart,
    ROUND_SUMMARY,
    stepIndex,
    STEPS,
    SUPPLY_POOL,
} from '@/lib/learn/steps';
import { home } from '@/routes';
import { create as builder } from '@/routes/armies';

/**
 * Basic training: the first round of an example game, step by step, for people who never played.
 * Everything is in the page, so it needs nothing from the server once it is open. The big button
 * at the bottom does it all: it rolls the next dice, then goes to the next step.
 */
const saved = useStorage<string>('army-builder:tutorial-step', '');

/** One player, or two: then every step speaks to both and says who does what. */
const savedMode = useStorage<string>('army-builder:tutorial-mode', 'solo');
const mode = ref<Mode>('solo');
const duo = computed(() => mode.value !== 'solo');

function choose(value: Mode): void {
    mode.value = value;
    savedMode.value = value;
}

const index = ref(0);
const step = computed(() => STEPS[index.value]);
const last = computed(() => index.value === STEPS.length - 1);

const text = computed(() =>
    duo.value ? DUO[step.value.id].text : step.value.text,
);
const turns = computed(() =>
    duo.value ? DUO[step.value.id].turns : undefined,
);
const rules = computed(() =>
    [step.value.rule, step.value.extra].filter((rule) => rule !== undefined),
);
/** Whose question it is, when two people play. */
const quizTitle = computed(() => {
    const side = step.value.quiz?.for;

    if (!duo.value) {
        return 'Your call';
    }

    if (!side) {
        return 'Question for both of you';
    }

    const name = playerName(side, mode.value);

    return name === 'You' ? 'Your call' : `Question for the ${name}`;
});

/** Dice stages already rolled in this step. */
const rolled = ref(0);
const script = computed(() =>
    step.value.attack
        ? nameSides(ATTACKS[step.value.attack], mode.value)
        : null,
);
const stages = computed(() =>
    script.value ? playAttack(script.value).stages : [],
);
const rolling = computed(() => rolled.value < stages.value.length);
const moment = computed(() =>
    rolling.value ? step.value.moment : (step.value.after ?? step.value.moment),
);

const chapter = computed(() =>
    CHAPTERS.findIndex((item) => item.key === step.value.chapter),
);
const chapterProgress = computed(() => {
    const steps = STEPS.filter((s) => s.chapter === step.value.chapter);

    return `${steps.indexOf(step.value) + 1} of ${steps.length}`;
});
const nextLabel = computed(() =>
    rolling.value
        ? stages.value[rolled.value].action
        : last.value
          ? 'Build your own army'
          : 'Next',
);

const scroller = ref<HTMLElement>();
const heading = ref<HTMLElement>();

function show(target: number): void {
    if (target < 0 || target >= STEPS.length) {
        return;
    }

    index.value = target;
    rolled.value = 0;
    saved.value = last.value ? '' : step.value.id;
    void nextTick(() => {
        scroller.value?.scrollTo({ top: 0 });
        heading.value?.focus({ preventScroll: true });
    });
}

function next(): void {
    if (rolling.value) {
        rolled.value++;
    } else if (last.value) {
        router.visit(builder());
    } else {
        show(index.value + 1);
    }
}

/** Pick up where you left; done here because the page can also render on a server. */
onMounted(() => {
    if (isMode(savedMode.value)) {
        mode.value = savedMode.value;
    }

    index.value = stepIndex(saved.value);
});

useEventListener('keydown', (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
    }

    const key = event.key.toUpperCase();

    if (key === 'ESCAPE') {
        router.visit(home());
    } else if (key === 'N' || key === 'ARROWRIGHT') {
        next();
    } else if (key === 'B' || key === 'ARROWLEFT') {
        show(index.value - 1);
    } else if (/^[1-5]$/.test(key)) {
        show(chapterStart(CHAPTERS[Number(key) - 1].key));
    } else {
        const picked = MODES.find((item) => item.hotkey === key);

        if (!picked || index.value !== 0) {
            return;
        }

        choose(picked.key);
    }

    event.preventDefault();
});
</script>

<template>
    <Head title="Learn to play">
        <meta
            head-key="description"
            name="description"
            content="Learn StarCraft: Tabletop Miniature Game step by step. A guided first round with a battle map, example dice rolls and the rules explained in plain words."
        />
    </Head>

    <div class="sc pm lt dark" :data-race="mode === 'zerg' ? 'zerg' : 'terran'">
        <header class="topbar pm-setup-bar">
            <Link :href="home()" class="menu-btn"><kbd>Esc</kbd> EXIT</Link>
            <div class="brand">BASIC TRAINING</div>
        </header>

        <nav class="lt-chapters" aria-label="Chapters">
            <button
                v-for="(item, i) in CHAPTERS"
                :key="item.key"
                type="button"
                :class="{ on: i === chapter, done: i < chapter }"
                :aria-current="i === chapter ? 'step' : undefined"
                @click="show(chapterStart(item.key))"
            >
                <span class="long">{{ item.name }}</span
                ><span class="short">{{ item.short }}</span
                ><kbd>{{ i + 1 }}</kbd>
            </button>
        </nav>
        <div class="lt-progress" aria-hidden="true">
            <i :style="{ width: `${(100 * (index + 1)) / STEPS.length}%` }" />
        </div>

        <main
            ref="scroller"
            class="lt-main"
            :class="{ 'no-map': !moment }"
            tabindex="-1"
        >
            <div v-if="moment" class="lt-stage-map">
                <LearnMap
                    :key="step.example ? 'example' : 'battle'"
                    :own-edge="duo ? 'Terran edge' : 'Your edge'"
                    :moment="moment"
                    :view="step.view"
                    :overlays="step.overlays"
                    :focus="step.focus"
                />
                <dl v-if="step.supply" class="lt-supply">
                    <div class="you">
                        <dt>{{ duo ? 'Terran supply' : 'Your supply' }}</dt>
                        <dd>{{ step.supply[0] }}/{{ SUPPLY_POOL }}</dd>
                    </div>
                    <div class="opponent">
                        <dt>Zerg supply</dt>
                        <dd>{{ step.supply[1] }}/{{ SUPPLY_POOL }}</dd>
                    </div>
                </dl>
                <p v-if="step.example" class="lt-example">
                    Example from another game
                </p>
            </div>

            <article :key="step.id" class="lt-text">
                <p class="pm-small">
                    {{ CHAPTERS[chapter].name }}, {{ chapterProgress }}
                </p>
                <h1 ref="heading" class="pm-title" tabindex="-1">
                    {{ step.title }}
                </h1>
                <p v-for="(paragraph, i) in text" :key="i">
                    {{ paragraph }}
                </p>

                <div
                    v-if="index === 0"
                    class="lt-modes"
                    role="group"
                    aria-label="Who is playing?"
                >
                    <button
                        v-for="item in MODES"
                        :key="item.key"
                        type="button"
                        class="pm-btn"
                        :class="{ on: item.key === mode }"
                        :aria-pressed="item.key === mode"
                        @click="choose(item.key)"
                    >
                        <span
                            ><b>{{ item.name }}</b
                            ><small>{{ item.text }}</small></span
                        ><kbd>{{ item.hotkey }}</kbd>
                    </button>
                </div>

                <LearnTurns v-if="turns" :turns="turns" :mode="mode" />
                <LearnGear v-if="step.gear" />

                <LearnDice
                    v-if="script"
                    :weapon="script.weapon"
                    :stages="stages"
                    :rolled="rolled"
                />

                <template v-if="step.card">
                    <figure class="lt-card">
                        <img
                            :src="`/cards/units/${step.card.slug}-front.webp`"
                            :alt="`The printed ${step.card.name} card`"
                            width="1280"
                            height="845"
                        />
                        <figcaption class="pm-small">
                            Card © Archon and Blizzard Entertainment, shown with
                            Archon's permission.
                        </figcaption>
                    </figure>
                    <dl class="lt-facts">
                        <div v-for="fact in step.card.facts" :key="fact.label">
                            <dt><b>{{ fact.value }}</b>{{ fact.label }}</dt>
                            <dd>{{ fact.text }}</dd>
                        </div>
                    </dl>
                </template>

                <ul v-if="step.list" class="lt-list">
                    <li v-for="item in step.list" :key="item.title">
                        <b>{{ item.title }}</b>
                        <span>{{ item.text }}</span>
                    </li>
                </ul>

                <LearnQuiz
                    v-if="step.quiz"
                    :quiz="step.quiz"
                    :title="quizTitle"
                />

                <section
                    v-for="rule in rules"
                    :key="rule.title"
                    class="pm-frame lt-rule"
                >
                    <h2 class="pm-h">{{ rule.title }}</h2>
                    <ul>
                        <li v-for="point in rule.points" :key="point">
                            {{ point }}
                        </li>
                    </ul>
                    <p class="pm-small">Rulebook {{ rule.ref }}</p>
                </section>

                <p v-if="step.atTable && !turns" class="lt-at-table">
                    <b>At your table</b> {{ step.atTable }}
                </p>

                <template v-if="last">
                    <section class="lt-summary">
                        <h2 class="pm-h">One round on one screen</h2>
                        <ol>
                            <li v-for="item in ROUND_SUMMARY" :key="item.phase">
                                <b>{{ item.phase }}</b> {{ item.text }}
                            </li>
                        </ol>
                    </section>
                    <section class="lt-summary">
                        <h2 class="pm-h">Your first real game</h2>
                        <p>
                            Open the builder and choose Preset armies in the
                            menu for a ready-made army from the rulebook. Then
                            choose Play this army: play mode shows what your
                            units can do in each phase and keeps the score.
                        </p>
                        <p class="pm-small">
                            This tutorial explains the basics. The full rules
                            and the latest FAQ are free at
                            <a
                                href="https://starcraft-tmg.com/downloads"
                                target="_blank"
                                rel="noopener"
                                >starcraft-tmg.com</a
                            >.
                        </p>
                    </section>
                    <button type="button" class="pm-btn" @click="show(0)">
                        Start again
                    </button>
                </template>
            </article>
        </main>

        <footer class="pm-foot lt-foot">
            <button
                type="button"
                class="pm-btn"
                :disabled="index === 0"
                @click="show(index - 1)"
            >
                Back<kbd>B</kbd>
            </button>
            <button type="button" class="pm-btn go" @click="next()">
                {{ nextLabel }}<kbd>N</kbd>
            </button>
        </footer>
    </div>
</template>
