<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { usePlayMode } from '@/composables/usePlay';
import { deploymentMap } from '@/lib/cardArt';
import type { Side } from '@/lib/play/game';
import { scan } from '@/routes';
import { create as builder } from '@/routes/armies';
import type { Deployment, Mission } from '@/types/army';

/** Before the game: pick up the saved game, or choose the scenario both players agreed on. */
const props = defineProps<{
    missions: Mission[];
    deployments: Deployment[];
    /** The address brought this army, so there is nothing to choose. */
    fixedArmy: boolean;
}>();

const play = usePlayMode();
const { army, armies, saved, roster, offline, online } = play;

const setup = reactive({
    mission: '',
    deployment: '',
    colour: 'red' as 'red' | 'blue',
    first: 'you' as Side,
});
const allMissions = ref(false);
const allDeployments = ref(false);
/** Starting a new game drops the saved one, so ask once. */
const confirming = ref(false);

/** The player's own cards first: the opponent brings the other half of the draft (rulebook 9.2). */
const mine = <T extends { slug: string }>(cards: T[], own: string[]): T[] => [
    ...cards.filter((card) => own.includes(card.slug)),
    ...cards.filter((card) => !own.includes(card.slug)),
];
const missions = computed(() =>
    mine(
        props.missions.filter((m) => m.sides[army.value!.scale]),
        army.value!.missions,
    ),
);
const deployments = computed(() =>
    mine(
        props.deployments.filter((d) => d.scale === army.value!.scale),
        army.value!.deployments,
    ),
);

const visible = <T extends { slug: string }>(
    cards: T[],
    own: string[],
    all: boolean,
    picked: string,
): T[] =>
    all || !cards.some((card) => own.includes(card.slug))
        ? cards
        : cards.filter(
              (card) => own.includes(card.slug) || card.slug === picked,
          );
const shownMissions = computed(() =>
    visible(
        missions.value,
        army.value!.missions,
        allMissions.value,
        setup.mission,
    ),
);
const shownDeployments = computed(() =>
    visible(
        deployments.value,
        army.value!.deployments,
        allDeployments.value,
        setup.deployment,
    ),
);

watch(
    army,
    () => {
        if (army.value) {
            setup.mission = missions.value[0]?.slug ?? '';
            setup.deployment = deployments.value[0]?.slug ?? '';
        }
    },
    { immediate: true },
);

const scaleName = computed(() =>
    army.value?.scale === 'standard' ? 'Standard' : 'Skirmish',
);
const unitCount = computed(
    () => roster.value?.units.filter((unit) => !unit.token).length ?? 0,
);

const savedText = computed(() => {
    if (!saved.value) {
        return '';
    }

    const { game, army: savedArmy } = saved.value;
    const mission = props.missions.find((m) => m.slug === game.mission);
    const rounds = mission?.sides[game.scale]?.game_length;

    return `${savedArmy.name}, ${mission?.name}, round ${game.round} of ${rounds}. You ${game.points.you}, opponent ${game.points.opponent}.`;
});

const offlineText = computed(() => {
    switch (offline.status) {
        case 'ready':
            return {
                title: 'Ready to play offline',
                text: `Your army, its cards and every ${scaleName.value} scenario are saved on this device.`,
            };
        case 'incomplete':
            return {
                title: 'Ready to play, some pictures are missing',
                text: 'Stats, abilities and scoring work offline. The missing card pictures load when you have internet.',
            };
        case 'failed':
            return online.value
                ? {
                      title: 'Not saved for offline play yet',
                      text: 'Saving failed. Reload this page while you have internet to try again.',
                  }
                : {
                      title: 'Not saved for offline play yet',
                      text: 'You are offline. Keep this page open and it saves as soon as you have internet.',
                  };
        case 'unsupported':
            return {
                title: 'This browser can’t save the page for offline play',
                text: 'Keep the page open during your game. Your progress is still saved on this device.',
            };
        default:
            return {
                title: 'Saving this army for offline play',
                text: offline.total
                    ? `${offline.done} of ${offline.total} pictures. Keep this page open while you still have internet.`
                    : 'Keep this page open while you still have internet.',
            };
    }
});

const canStart = computed(
    () =>
        unitCount.value > 0 && setup.mission !== '' && setup.deployment !== '',
);

function start(): void {
    if (saved.value && !confirming.value) {
        confirming.value = true;

        return;
    }

    play.start({ ...setup });
}

const side = (mission: Mission) => mission.sides[army.value!.scale]!;
</script>

<template>
    <div class="pm-scroll pm-setup">
        <div v-if="!army" class="pm-column pm-empty">
            <h1 class="pm-title">No army on this device</h1>
            <p>
                Open an army in the builder and choose Play this army in the
                menu, or scan the QR code on another player's phone. It is then
                saved here for your game, also without internet.
            </p>
            <a :href="scan.url()" class="pm-btn">Scan army code</a>
            <a :href="builder.url()" class="pm-btn go">Open the builder</a>
        </div>

        <div v-else class="pm-column">
            <header>
                <h1 class="pm-title">New game</h1>
                <p class="pm-muted">
                    {{ army.name }}, {{ scaleName }}, {{ unitCount }}
                    {{ unitCount === 1 ? 'unit' : 'units' }}
                </p>
            </header>

            <section v-if="saved" class="pm-frame on pm-resume">
                <h2>You have a game in progress</h2>
                <p>{{ savedText }}</p>
                <button type="button" class="pm-btn go" @click="play.resume()">
                    Continue game
                </button>
            </section>

            <section
                class="pm-frame pm-offline"
                :class="offline.status"
                role="status"
            >
                <h2>{{ offlineText.title }}</h2>
                <p>{{ offlineText.text }}</p>
                <div
                    v-if="offline.status === 'saving' && offline.total"
                    class="pm-progress"
                    aria-hidden="true"
                >
                    <i
                        :style="{
                            width: `${(100 * offline.done) / offline.total}%`,
                        }"
                    />
                </div>
                <p v-if="offline.status === 'ready'" class="pm-small">
                    Phones can clear saved pages you haven’t opened for a while,
                    so open this page once before you leave for a game.
                </p>
            </section>

            <section v-if="!fixedArmy">
                <h2 class="pm-h">Army</h2>
                <div v-if="armies.length > 1" class="pm-options">
                    <button
                        v-for="choice in armies"
                        :key="choice.key"
                        type="button"
                        class="pm-frame pm-option"
                        :class="{ on: choice.key === army.key }"
                        :aria-pressed="choice.key === army.key"
                        @click="play.chooseArmy(choice)"
                    >
                        <b>{{ choice.name }}</b>
                        <span>{{ choice.faction.name }}</span>
                    </button>
                </div>
                <a v-if="online" :href="scan.url()" class="pm-btn"
                    >Scan army code</a
                >
            </section>

            <div class="pm-setup-grid">
                <section>
                    <h2 class="pm-h">Scenario</h2>
                    <div class="pm-options">
                        <button
                            v-for="mission in shownMissions"
                            :key="mission.slug"
                            type="button"
                            class="pm-frame pm-option"
                            :class="{ on: setup.mission === mission.slug }"
                            :aria-pressed="setup.mission === mission.slug"
                            @click="setup.mission = mission.slug"
                        >
                            <b>{{ mission.name }}</b>
                            <span
                                >{{ side(mission).starting_supply }} supply, +{{
                                    side(mission).supply_per_round
                                }}
                                per round,
                                {{ side(mission).game_length }} rounds</span
                            >
                            <span
                                v-if="army.missions.includes(mission.slug)"
                                class="pm-mine"
                                >In your army list</span
                            >
                        </button>
                    </div>
                    <button
                        v-if="shownMissions.length < missions.length"
                        type="button"
                        class="pm-btn"
                        @click="allMissions = true"
                    >
                        Show
                        {{ missions.length - shownMissions.length }} other
                        scenarios
                    </button>
                </section>

                <section>
                    <h2 class="pm-h">Deployment</h2>
                    <div class="pm-maps">
                        <button
                            v-for="deployment in shownDeployments"
                            :key="deployment.slug"
                            type="button"
                            class="pm-frame pm-map"
                            :class="[
                                deployment.scale,
                                { on: setup.deployment === deployment.slug },
                            ]"
                            :aria-pressed="setup.deployment === deployment.slug"
                            @click="setup.deployment = deployment.slug"
                        >
                            <img
                                :src="deploymentMap(deployment.slug)"
                                alt=""
                                class="pm-tactical"
                            />
                            <b>{{ deployment.name }}</b>
                            <span
                                v-if="
                                    army.deployments.includes(deployment.slug)
                                "
                                class="pm-mine"
                                >In your army list</span
                            >
                        </button>
                    </div>
                    <button
                        v-if="shownDeployments.length < deployments.length"
                        type="button"
                        class="pm-btn"
                        @click="allDeployments = true"
                    >
                        Show
                        {{ deployments.length - shownDeployments.length }} other
                        deployments
                    </button>
                </section>

                <section>
                    <h2 class="pm-h">Your colour</h2>
                    <div class="pm-choice">
                        <button
                            v-for="colour in ['red', 'blue'] as const"
                            :key="colour"
                            type="button"
                            class="pm-btn"
                            :class="[{ on: setup.colour === colour }, colour]"
                            :aria-pressed="setup.colour === colour"
                            @click="setup.colour = colour"
                        >
                            {{ colour === 'red' ? 'Red' : 'Blue' }}
                        </button>
                    </div>
                </section>

                <section>
                    <h2 class="pm-h">First player</h2>
                    <div class="pm-choice">
                        <button
                            v-for="who in ['you', 'opponent'] as const"
                            :key="who"
                            type="button"
                            class="pm-btn"
                            :class="{ on: setup.first === who }"
                            :aria-pressed="setup.first === who"
                            @click="setup.first = who"
                        >
                            {{ who === 'you' ? 'You' : 'Opponent' }}
                        </button>
                    </div>
                </section>
            </div>
        </div>
    </div>

    <footer v-if="army" class="pm-foot pm-setup-foot">
        <p v-if="confirming" role="alert">
            This replaces your game in progress.
        </p>
        <p v-else-if="!unitCount" role="alert">
            This army has no units yet. Add some in the builder first.
        </p>
        <button
            type="button"
            class="pm-btn go"
            :disabled="!canStart"
            @click="start"
        >
            {{ confirming ? 'Start anyway' : 'Start game' }}
        </button>
    </footer>
</template>
