<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { useEventListener, useMediaQuery } from '@vueuse/core';
import { computed } from 'vue';
import PlayAbilities from '@/components/play/PlayAbilities.vue';
import PlayMission from '@/components/play/PlayMission.vue';
import PlayScore from '@/components/play/PlayScore.vue';
import PlaySetup from '@/components/play/PlaySetup.vue';
import PlaySheet from '@/components/play/PlaySheet.vue';
import PlayTopBar from '@/components/play/PlayTopBar.vue';
import PlayUnitDetail from '@/components/play/PlayUnitDetail.vue';
import PlayUnitList from '@/components/play/PlayUnitList.vue';
import { providePlay, usePlay } from '@/composables/usePlay';
import type { PlayTab } from '@/composables/usePlay';
import { COMBAT, SCORING } from '@/lib/play/game';
import type { Deployment, Mission } from '@/types/army';
import type { PlayArmy } from '@/types/play';

/**
 * Play mode: the army at the table. Phone first: one screen at a time with tabs at the bottom.
 * A tablet shows the units next to the rest, a laptop also keeps the score in view.
 */
const props = defineProps<{
    army: PlayArmy | null;
    missions: Mission[];
    deployments: Deployment[];
    backUrl: string;
}>();

const play = usePlay(props);
providePlay(play);

const { loaded, army, game, ui, waiting, points, nextLabel } = play;

const wide = useMediaQuery('(min-width: 700px)');
const full = useMediaQuery('(min-width: 1100px)');

/** On a laptop the score is always there, so its tab makes way for the unit. */
const tab = computed<PlayTab>(() =>
    full.value && ui.tab === 'score' ? 'units' : ui.tab,
);
const showList = computed(
    () => wide.value || (tab.value === 'units' && !ui.unitOpen),
);
const showUnit = computed(
    () => tab.value === 'units' && (wide.value || ui.unitOpen),
);
const showScore = computed(() => full.value || tab.value === 'score');

const TABS: { tab: PlayTab; label: string; hotkey: string }[] = [
    { tab: 'units', label: 'Units', hotkey: 'U' },
    { tab: 'abilities', label: 'Abilities', hotkey: 'A' },
    { tab: 'mission', label: 'Mission', hotkey: 'M' },
    { tab: 'score', label: 'Score', hotkey: 'S' },
];
const tabs = computed(() =>
    TABS.filter((item) => item.tab !== 'score' || !full.value),
);

const status = computed(() => {
    const g = game.value!;

    if (g.result) {
        return 'Game over';
    }

    if (g.phase === SCORING) {
        return `This round: you +${points.value.you}, opponent +${points.value.opponent}`;
    }

    const left = waiting.value.length;

    if (!Object.values(g.units).some((unit) => unit.at === 'table')) {
        return 'No units on the table yet';
    }

    if (g.phase === COMBAT) {
        return left ? `${left} still to fight` : 'Mark units that are engaged';
    }

    return left
        ? `${left} ${left === 1 ? 'unit' : 'units'} not activated`
        : 'All units activated';
});

useEventListener('keydown', (event: KeyboardEvent) => {
    if (!game.value || event.ctrlKey || event.metaKey || event.altKey) {
        return;
    }

    if (event.key === 'Escape') {
        if (ui.sheet) {
            play.closeSheet();
        } else if (ui.unitOpen && !wide.value) {
            ui.unitOpen = false;
        } else {
            ui.sheet = { kind: 'menu' };
        }

        return;
    }

    if (ui.sheet) {
        if (event.key.toUpperCase() === 'I' && ui.sheet.kind === 'card') {
            play.closeSheet();
        }

        return;
    }

    const key = event.key.toUpperCase();
    const target = tabs.value.find((item) => item.hotkey === key);

    if (target) {
        play.showTab(target.tab);
    } else if (['1', '2', '3', '4'].includes(key)) {
        play.showPhase(Number(key) - 1);
    } else if (key === 'Z') {
        play.undo();
    } else if (key === 'N') {
        play.next();
    } else if (key === 'ARROWDOWN' || key === 'ARROWUP') {
        play.stepUnit(key === 'ARROWDOWN' ? 1 : -1);
    } else if (key === 'I' && play.selected.value) {
        ui.sheet = {
            kind: 'card',
            slug: play.selected.value.slug,
            name: play.selected.value.card.name,
            unit: true,
        };
    } else {
        return;
    }

    event.preventDefault();
});
</script>

<template>
    <Head title="Play" />

    <div class="sc pm dark" :data-race="army?.faction.race ?? 'terran'">
        <template v-if="loaded && game">
            <PlayTopBar />

            <main class="pm-main">
                <PlayUnitList v-if="showList" />

                <div
                    v-if="
                        showUnit ||
                        tab === 'abilities' ||
                        tab === 'mission' ||
                        (wide && !showScore)
                    "
                    class="pm-pane"
                >
                    <nav v-if="wide" class="pm-tabs top" aria-label="Play mode">
                        <button
                            v-for="item in tabs"
                            :key="item.tab"
                            type="button"
                            :class="{ on: tab === item.tab }"
                            :aria-current="
                                tab === item.tab ? 'page' : undefined
                            "
                            @click="play.showTab(item.tab)"
                        >
                            {{ item.tab === 'units' ? 'Unit' : item.label
                            }}<kbd>{{ item.hotkey }}</kbd>
                        </button>
                    </nav>
                    <PlayUnitDetail v-if="showUnit" />
                    <PlayAbilities v-else-if="tab === 'abilities'" />
                    <PlayMission v-else-if="tab === 'mission'" />
                </div>

                <div v-if="showScore" class="pm-pane pm-score-pane">
                    <nav
                        v-if="wide && !full"
                        class="pm-tabs top"
                        aria-label="Play mode"
                    >
                        <button
                            v-for="item in tabs"
                            :key="item.tab"
                            type="button"
                            :class="{ on: tab === item.tab }"
                            :aria-current="
                                tab === item.tab ? 'page' : undefined
                            "
                            @click="play.showTab(item.tab)"
                        >
                            {{ item.tab === 'units' ? 'Unit' : item.label
                            }}<kbd>{{ item.hotkey }}</kbd>
                        </button>
                    </nav>
                    <PlayScore />
                </div>
            </main>

            <footer class="pm-foot">
                <span role="status">{{ status }}</span>
                <button type="button" class="pm-btn go" @click="play.next()">
                    {{ nextLabel }}<kbd>N</kbd>
                </button>
            </footer>

            <nav v-if="!wide" class="pm-tabs bottom" aria-label="Play mode">
                <button
                    v-for="item in tabs"
                    :key="item.tab"
                    type="button"
                    :class="{ on: tab === item.tab }"
                    :aria-current="tab === item.tab ? 'page' : undefined"
                    @click="play.showTab(item.tab)"
                >
                    {{ item.label }}
                </button>
            </nav>
        </template>

        <template v-else>
            <header class="topbar pm-setup-bar">
                <a :href="backUrl" class="menu-btn">BACK</a>
                <div class="brand">PLAY MODE</div>
            </header>
            <PlaySetup
                v-if="loaded"
                :missions="missions"
                :deployments="deployments"
                :fixed-army="props.army !== null"
            />
            <p v-else class="pm-loading">Loading your army</p>
        </template>

        <PlaySheet :back-url="backUrl" />
    </div>
</template>
