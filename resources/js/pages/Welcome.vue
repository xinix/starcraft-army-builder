<script setup lang="ts">
import { Head, Link, router } from '@inertiajs/vue3';
import { useEventListener } from '@vueuse/core';
import { computed, onMounted, shallowRef } from 'vue';
import { useKeyboardLayout } from '@/composables/useKeyboardLayout';
import { NEWS } from '@/lib/news';
import { GAME_PHASES } from '@/lib/play/game';
import { gameInProgress } from '@/lib/play/storage';
import type { SavedGame } from '@/lib/play/storage';
import { APP_VERSION } from '@/lib/version';
import { learn, login, play, register, scan } from '@/routes';
import { create as builder } from '@/routes/armies';
import { edit as settings } from '@/routes/profile';

type Race = 'terran' | 'zerg' | 'protoss';
type PopularUnit = { name: string; race: Race; armies: number };

/** Community numbers from SiteStats: counts only, refreshed every few minutes. */
type SiteStats = {
    commanders: number;
    armies: number;
    shared: number;
    races: Record<Race, number>;
    scales: { skirmish: number; standard: number };
    factions: {
        name: string;
        race: Race;
        abbreviation: string;
        armies: number;
    }[];
    heroes: PopularUnit[];
    units: PopularUnit[];
};

const props = defineProps<{ stats: SiteStats }>();

/** The first command card keys, as printed on the visitor's keyboard. */
const { label } = useKeyboardLayout();

const STEPS = [
    {
        key: 'F1',
        title: 'Faction',
        text: 'Pick Terran, Zerg or Protoss, a faction card and the game size.',
    },
    {
        key: 'F2',
        title: 'Buildings',
        text: 'Spend vespene gas on tactical cards that open army slots.',
    },
    {
        key: 'F3',
        title: 'Recruit',
        text: 'Fill the slots with units and upgrades within your minerals.',
    },
    {
        key: 'F4',
        title: 'Scenario',
        text: 'Choose two missions and two deployments, then save, share or print.',
    },
];

const RACES: { key: Race; name: string }[] = [
    { key: 'terran', name: 'Terran' },
    { key: 'zerg', name: 'Zerg' },
    { key: 'protoss', name: 'Protoss' },
];

/** The newest release gets the wide panel, the three before it a card each. */
const [latest, ...rest] = NEWS;
const earlier = rest.slice(0, 3);

const number = new Intl.NumberFormat('en-GB');

const percent = (part: number, whole: number): number =>
    whole ? Math.round((part / whole) * 100) : 0;

const topFaction = computed(() => props.stats.factions[0]?.armies ?? 0);

const scaleSplit = computed(() => {
    const { skirmish, standard } = props.stats.scales;

    return {
        skirmish: percent(skirmish, skirmish + standard),
        standard: percent(standard, skirmish + standard),
    };
});

/** The game being played on this device; known only once the page runs in the browser. */
const running = shallowRef<SavedGame | null>(null);

const readGame = (): void => {
    running.value = gameInProgress();
};

const runningText = computed(() => {
    if (!running.value) {
        return '';
    }

    const { army, game } = running.value;

    return `${army.name}: round ${game.round}, ${GAME_PHASES[game.phase]} phase. You ${game.points.you}, opponent ${game.points.opponent}.`;
});

onMounted(readGame);
// The browser's Back button can bring this page back as it was before the game moved on.
useEventListener('pageshow', readGame);

useEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key.toLowerCase() === 'b' && !event.ctrlKey && !event.metaKey) {
        router.visit(builder());
    } else if (
        event.key.toLowerCase() === 'c' &&
        !event.ctrlKey &&
        !event.metaKey
    ) {
        router.visit(scan());
    } else if (
        event.key.toLowerCase() === 'l' &&
        !event.ctrlKey &&
        !event.metaKey
    ) {
        router.visit(learn());
    } else if (
        running.value &&
        event.key.toLowerCase() === 'p' &&
        !event.ctrlKey &&
        !event.metaKey
    ) {
        window.location.assign(play.url());
    }
});
</script>

<template>
    <Head title="Welcome" />

    <div class="sc welcome dark" data-race="terran">
        <header class="topbar">
            <span class="brand"
                >ARMY BUILDER<small
                    >STARCRAFT TMG<span class="ver"
                        >v{{ APP_VERSION }}</span
                    ></small
                ></span
            >
            <div class="spacer" />
            <template v-if="$page.props.auth.user">
                <Link :href="builder()" class="menu-btn">BUILDER</Link>
                <Link :href="settings()" class="menu-btn">SETTINGS</Link>
            </template>
            <template v-else>
                <Link :href="login()" class="menu-btn">LOG IN</Link>
                <Link :href="register()" class="menu-btn">REGISTER</Link>
            </template>
        </header>

        <main class="main welcome-main">
            <section class="welcome-hero">
                <h1>Build your army</h1>
                <p class="welcome-lead">
                    An army builder for StarCraft: Tabletop Miniature Game. Pick
                    a faction, spend vespene gas on tactical cards, recruit
                    units with minerals and choose your missions and
                    deployments. The builder checks every army building rule as
                    you go, so your list is legal when it reaches the table.
                </p>
                <div v-if="running" class="welcome-continue">
                    <!-- A normal link, so the page saved for offline use opens without a connection. -->
                    <a
                        :href="play.url()"
                        class="welcome-cta"
                        aria-describedby="running-game"
                        ><kbd>P</kbd> Continue game</a
                    >
                    <p id="running-game">{{ runningText }}</p>
                </div>
                <div class="welcome-ctas">
                    <Link
                        :href="builder()"
                        class="welcome-cta"
                        :class="{ alt: running }"
                        ><kbd>B</kbd> Open the builder</Link
                    >
                    <Link :href="learn()" class="welcome-cta alt"
                        ><kbd>L</kbd> Learn to play</Link
                    >
                    <Link :href="scan()" class="welcome-cta alt"
                        ><kbd>C</kbd> Scan army code</Link
                    >
                </div>
                <p class="welcome-small">
                    New to the game? Learn to play guides you through your first
                    round. Building works without an account. Log in to save,
                    share and print your army lists.
                </p>
            </section>

            <section class="welcome-section">
                <h2 class="welcome-h">What's new</h2>

                <article class="news-latest">
                    <p class="news-meta">
                        <b>New</b> v{{ latest.version }} · {{ latest.date }}
                    </p>
                    <h3>{{ latest.title }}</h3>
                    <p>{{ latest.text }}</p>
                    <ul v-if="latest.points" class="news-points">
                        <li v-for="point in latest.points" :key="point.title">
                            <strong>{{ point.title }}</strong>
                            <span>{{ point.text }}</span>
                        </li>
                    </ul>
                </article>

                <div class="news-earlier">
                    <article v-for="item in earlier" :key="item.version">
                        <p class="news-meta">
                            v{{ item.version }} · {{ item.date }}
                        </p>
                        <h3>{{ item.title }}</h3>
                        <p>{{ item.text }}</p>
                    </article>
                </div>
            </section>

            <section class="welcome-section">
                <h2 class="welcome-h">How it works</h2>
                <ol class="welcome-steps">
                    <li v-for="(step, i) in STEPS" :key="step.key">
                        <span class="welcome-step-n"
                            ><kbd>{{ step.key }}</kbd> {{ i + 1 }}.
                            {{ step.title }}</span
                        >
                        <span>{{ step.text }}</span>
                    </li>
                </ol>

                <div class="welcome-controls">
                    <h3>Controls like the video game</h3>
                    <p>
                        The builder plays like StarCraft II. Every card sits on
                        a command card with its own hotkey (<kbd>{{
                            label(0)
                        }}</kbd
                        >&nbsp;<kbd>{{ label(1) }}</kbd>&nbsp;<kbd>{{
                            label(2)
                        }}</kbd
                        >&nbsp;…), <kbd>F1</kbd> to <kbd>F4</kbd> switch steps
                        and <kbd>F10</kbd> opens the menu, so you can build a
                        whole army without touching the mouse.
                        <strong
                            >It works best on a desktop or laptop with a
                            keyboard.</strong
                        >
                        Phones and tablets work too, with tap controls.
                    </p>
                </div>
            </section>

            <section class="welcome-section">
                <h2 class="welcome-h">The community so far</h2>

                <div class="stat-tiles">
                    <div class="stat-tile">
                        <b>{{ number.format(stats.commanders) }}</b>
                        <span>Commanders</span>
                    </div>
                    <div class="stat-tile">
                        <b>{{ number.format(stats.armies) }}</b>
                        <span>Armies built</span>
                    </div>
                    <div class="stat-tile">
                        <b>{{ number.format(stats.shared) }}</b>
                        <span>Armies shared</span>
                    </div>
                    <div class="stat-tile">
                        <b
                            >{{ scaleSplit.skirmish }}% /
                            {{ scaleSplit.standard }}%</b
                        >
                        <span>Skirmish / Standard</span>
                    </div>
                </div>

                <p v-if="!stats.armies" class="welcome-empty">
                    No armies saved yet. Yours could be the first.
                </p>

                <div v-else class="stat-panels">
                    <div class="stat-panel">
                        <h3>Armies per race</h3>
                        <div class="race-split" aria-hidden="true">
                            <span
                                v-for="race in RACES"
                                :key="race.key"
                                :class="`race-${race.key}`"
                                :style="{
                                    flexGrow: stats.races[race.key],
                                }"
                            />
                        </div>
                        <ul class="stat-list">
                            <li
                                v-for="race in RACES"
                                :key="race.key"
                                :class="`race-${race.key}`"
                            >
                                <span>{{ race.name }}</span>
                                <b
                                    >{{ stats.races[race.key] }}
                                    <small
                                        >{{
                                            percent(
                                                stats.races[race.key],
                                                stats.armies,
                                            )
                                        }}%</small
                                    ></b
                                >
                            </li>
                        </ul>
                    </div>

                    <div class="stat-panel">
                        <h3>Armies per faction</h3>
                        <ul class="stat-list stat-bars">
                            <li
                                v-for="faction in stats.factions"
                                :key="faction.name"
                                :class="`race-${faction.race}`"
                            >
                                <span>{{ faction.name }}</span>
                                <b>{{ faction.armies }}</b>
                                <i
                                    :style="{
                                        width: `${percent(faction.armies, topFaction)}%`,
                                    }"
                                />
                            </li>
                        </ul>
                    </div>

                    <div class="stat-panel">
                        <h3>Most popular heroes</h3>
                        <ol class="stat-list stat-rank">
                            <li
                                v-for="hero in stats.heroes"
                                :key="hero.name"
                                :class="`race-${hero.race}`"
                            >
                                <span>{{ hero.name }}</span>
                                <b
                                    >{{ hero.armies }}
                                    <small>{{
                                        hero.armies === 1 ? 'army' : 'armies'
                                    }}</small></b
                                >
                            </li>
                            <li v-if="!stats.heroes.length" class="muted">
                                No heroes fielded yet
                            </li>
                        </ol>

                        <h3>Most popular units</h3>
                        <ol class="stat-list stat-rank">
                            <li
                                v-for="unit in stats.units"
                                :key="unit.name"
                                :class="`race-${unit.race}`"
                            >
                                <span>{{ unit.name }}</span>
                                <b
                                    >{{ unit.armies }}
                                    <small>{{
                                        unit.armies === 1 ? 'army' : 'armies'
                                    }}</small></b
                                >
                            </li>
                        </ol>
                    </div>
                </div>
            </section>

            <section class="welcome-section welcome-support">
                <h2 class="welcome-h">Free, fan-made, and staying that way</h2>
                <p>
                    This army builder is a fan project, built in my spare time.
                    Using it is free and always will be: I will never charge for
                    it, and there are no ads or paid features.
                </p>
            </section>
        </main>

        <footer class="welcome-legal">
            <p>
                Unofficial, fan-made army builder. Not affiliated with or
                endorsed by Blizzard Entertainment or Archon.
            </p>
            <p>
                StarCraft is a trademark of Blizzard Entertainment, Inc.
                StarCraft: Tabletop Miniature Game is made by Archon under
                licence from Blizzard. All names, card data and trademarks
                belong to their respective owners.
            </p>
        </footer>
    </div>
</template>
