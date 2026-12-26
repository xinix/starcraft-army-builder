import { router } from '@inertiajs/vue3';
import { useOnline } from '@vueuse/core';
import {
    computed,
    inject,
    onMounted,
    provide,
    reactive,
    ref,
    shallowRef,
    watch,
} from 'vue';
import type { InjectionKey } from 'vue';
import {
    COMBAT,
    GAME_PHASES,
    MOVEMENT,
    SCORING,
    advance,
    currentSupply,
    damage,
    deploy,
    fitsPool,
    heal,
    loseModel,
    newGame,
    returnModel,
    roundPoints,
    supplyOnTable,
    supplyPool,
    takeOff,
    toggleActivated,
    useCardAbility,
    useUnitAbility,
    waitingUnits,
} from '@/lib/play/game';
import type { Game, GameSetup, Table } from '@/lib/play/game';
import {
    canSaveOffline,
    cardImages,
    isSaved,
    keepStorage,
    saveForOffline,
} from '@/lib/play/offline';
import { buildRoster } from '@/lib/play/roster';
import type { PlayCard, PlayUnit } from '@/lib/play/roster';
import {
    clearGame,
    saveArmy,
    savedArmies,
    savedGame,
    saveGame,
} from '@/lib/play/storage';
import type { SavedGame } from '@/lib/play/storage';
import { play as playRoute } from '@/routes';
import type { CardAbility, Deployment, Mission } from '@/types/army';
import type { PlayArmy } from '@/types/play';

export type PlayTab = 'units' | 'abilities' | 'mission' | 'score';

export type PlaySheet =
    | { kind: 'pay'; unit: PlayUnit; ability: CardAbility }
    | { kind: 'card'; slug: string; name: string; unit: boolean }
    | { kind: 'result' }
    | { kind: 'menu' };

export type OfflineStatus =
    | 'checking'
    | 'saving'
    | 'ready'
    | 'incomplete'
    | 'failed'
    | 'unsupported';

type Props = {
    army: PlayArmy | null;
    missions: Mission[];
    deployments: Deployment[];
};

const UNDO_STEPS = 40;

/**
 * Play mode: the game on this device, the screens around it, and saving it for offline use.
 * Every change goes through `change`, which keeps undo steps and stores the game at once.
 */
export function usePlay(props: Props) {
    /** False on the server and until the device storage is read. */
    const loaded = ref(false);
    const armies = shallowRef<PlayArmy[]>([]);
    const army = shallowRef<PlayArmy | null>(props.army);
    const saved = shallowRef<SavedGame | null>(null);
    const game = shallowRef<Game | null>(null);
    const past = shallowRef<Game[]>([]);
    /** The browser refused to store the game. */
    const notStored = ref(false);

    const ui = reactive({
        tab: 'units' as PlayTab,
        /** Phase on screen; it can run ahead of the game to plan. */
        view: MOVEMENT,
        unit: '',
        /** On a phone the unit covers the list. */
        unitOpen: false,
        filter: 'All' as 'All' | 'Active' | 'Reaction' | 'Passive',
        sheet: null as PlaySheet | null,
    });

    const roster = computed(() =>
        army.value ? buildRoster(army.value) : null,
    );
    const mission = computed(() =>
        props.missions.find((m) => m.slug === game.value?.mission)!,
    );
    const deployment = computed(() =>
        props.deployments.find((d) => d.slug === game.value?.deployment)!,
    );
    /** The army and mission side for the rules; only read while a game runs. */
    const table = computed<Table>(() => ({
        roster: roster.value!,
        side: mission.value.sides[game.value!.scale]!,
    }));

    function resetScreen(): void {
        Object.assign(ui, {
            tab: 'units',
            view: game.value?.phase ?? MOVEMENT,
            unit: roster.value?.units[0]?.id ?? '',
            unitOpen: false,
            filter: 'All',
            sheet: null,
        });
    }

    function store(): void {
        if (army.value && game.value) {
            notStored.value = !saveGame(army.value, game.value);
        }
    }

    function change(act: (next: Game) => void): void {
        if (!game.value) {
            return;
        }

        const next = structuredClone(game.value);
        act(next);
        past.value = [...past.value, game.value].slice(-UNDO_STEPS);
        game.value = next;
        store();
    }

    function undo(): void {
        const previous = past.value.at(-1);

        if (!previous) {
            return;
        }

        const phase = game.value?.phase;
        past.value = past.value.slice(0, -1);
        game.value = previous;
        ui.sheet = null;

        if (previous.phase !== phase) {
            showPhase(previous.phase);
        }

        store();
    }

    function start(setup: Omit<GameSetup, 'scale'>): void {
        if (!army.value || !roster.value) {
            return;
        }

        game.value = newGame(
            { ...setup, scale: army.value.scale },
            roster.value,
        );
        past.value = [];
        resetScreen();
        store();
        void keepStorage();
        stayOnPlayPage();
    }

    function resume(): void {
        if (!saved.value) {
            return;
        }

        army.value = saved.value.army;
        game.value = saved.value.game;
        past.value = [];
        resetScreen();
        stayOnPlayPage();
    }

    /** From here a reload needs no army from the server, so the address becomes the page saved for offline use. */
    function stayOnPlayPage(): void {
        router.replace({
            url: playRoute.url(),
            preserveState: true,
            preserveScroll: true,
        });
    }

    /** Leave the finished or running game for a new one with the same army. */
    function newSetup(): void {
        saved.value = game.value?.result ? null : savedGame();

        if (game.value?.result) {
            clearGame();
        }

        game.value = null;
        past.value = [];
        ui.sheet = null;
    }

    function chooseArmy(choice: PlayArmy): void {
        army.value = choice;
    }

    // ── Screens ─────────────────────────────────────────────────────────

    function showPhase(phase: number): void {
        ui.view = phase;
        ui.unitOpen = false;

        if (phase === SCORING) {
            ui.tab = 'score';
        } else if (ui.tab === 'score') {
            ui.tab = 'units';
        }
    }

    function showTab(tab: PlayTab): void {
        ui.tab = tab;
        ui.unitOpen = false;
    }

    function openUnit(unit: PlayUnit): void {
        ui.unit = unit.id;
        ui.unitOpen = true;
        ui.tab = 'units';
    }

    function stepUnit(by: number): void {
        const units = roster.value?.units ?? [];
        const index = units.findIndex((unit) => unit.id === ui.unit);
        ui.unit =
            units[(index + by + units.length) % units.length]?.id ?? ui.unit;
    }

    function next(): void {
        if (game.value?.result) {
            ui.sheet = { kind: 'result' };

            return;
        }

        change((g) => advance(g, table.value));
        showPhase(game.value!.phase);

        if (game.value!.result) {
            ui.sheet = { kind: 'result' };
        }
    }

    const nextLabel = computed(() => {
        const g = game.value;

        if (!g) {
            return '';
        }

        if (g.result) {
            return 'Result';
        }

        if (g.phase < SCORING) {
            return `Start ${GAME_PHASES[g.phase + 1]}`;
        }

        return g.round >= table.value.side.game_length
            ? 'Finish game'
            : `Start round ${g.round + 1}`;
    });

    // ── Unit button ─────────────────────────────────────────────────────

    type UnitButton = {
        label: string;
        look: 'go' | 'done' | 'plain' | 'off';
        act: (() => void) | null;
    };

    /** The one button on a unit's row: what it can do next in the phase on screen. */
    function unitButton(unit: PlayUnit): UnitButton {
        const g = game.value!;
        const state = g.units[unit.id];
        const now = ui.view === g.phase && !g.result;
        const off = (label: string): UnitButton => ({
            label,
            look: 'off',
            act: null,
        });
        const toggle = () =>
            change((next) => toggleActivated(next, unit, ui.view));

        if (state.at === 'destroyed' && !unit.token) {
            return off('Destroyed');
        }

        if (state.at !== 'table') {
            const canPlace = unit.token ? ui.view < SCORING : ui.view === 0;

            if (!canPlace || !now) {
                return off(unit.token ? 'Not in play' : 'In reserve');
            }

            if (!fitsPool(g, table.value, unit)) {
                return off(`Needs ${unitSupply(unit)} supply`);
            }

            return {
                label: unit.token ? 'Place' : 'Deploy',
                look: unit.token ? 'plain' : 'go',
                act: () => change((next) => deploy(next, unit)),
            };
        }

        if (ui.view === SCORING) {
            return off(`Supply ${unitSupply(unit)}`);
        }

        if (unit.structure) {
            return off('In play');
        }

        const activated = state.activated[ui.view];

        if (!now) {
            return off(activated ? 'Done' : 'Waiting');
        }

        if (activated) {
            return {
                label: ui.view === COMBAT ? 'Fought' : 'Done',
                look: 'done',
                act: toggle,
            };
        }

        if (ui.view === COMBAT && !state.engaged) {
            return {
                label: 'Engaged?',
                look: 'plain',
                act: () => setEngaged(unit, true),
            };
        }

        return {
            label: ui.view === COMBAT ? 'Fight' : 'Activate',
            look: 'go',
            act: toggle,
        };
    }

    const unitSupply = (unit: PlayUnit): number =>
        currentSupply(unit, game.value!.units[unit.id]);

    function setEngaged(unit: PlayUnit, engaged: boolean): void {
        change((g) => (g.units[unit.id].engaged = engaged));
    }

    // ── Offline ─────────────────────────────────────────────────────────

    const online = useOnline();
    const offline = reactive({
        status: 'checking' as OfflineStatus,
        done: 0,
        total: 0,
    });
    let saving = 0;

    async function prepareOffline(): Promise<void> {
        const target = army.value;

        if (!target) {
            return;
        }

        if (!canSaveOffline()) {
            offline.status = 'unsupported';

            return;
        }

        const run = ++saving;
        const images = cardImages(target, props.missions, props.deployments);
        const already = await isSaved(images).catch(() => false);

        if (run !== saving) {
            return;
        }

        offline.status = already ? 'ready' : 'saving';
        offline.done = 0;
        offline.total = images.length;

        if (!navigator.onLine) {
            offline.status = already ? 'ready' : 'failed';

            return;
        }

        try {
            const missing = await saveForOffline(images, (done) => {
                if (run === saving) {
                    offline.done = done;
                }
            });

            if (run === saving) {
                offline.status = missing ? 'incomplete' : 'ready';
            }
        } catch {
            // What was saved before still works.
            if (run === saving && !already) {
                offline.status = 'failed';
            }
        }
    }

    onMounted(() => {
        if (props.army) {
            saveArmy(props.army);
        }

        armies.value = savedArmies();
        saved.value = savedGame();

        if (saved.value?.game.result) {
            saved.value = null;
        }

        army.value = props.army ?? saved.value?.army ?? armies.value[0] ?? null;

        // The bare page is where a reload lands: go straight back into the game.
        if (!props.army && saved.value) {
            resume();
        }

        loaded.value = true;
        void prepareOffline();
        watch(army, () => void prepareOffline());
        watch(online, (isOnline) => {
            if (isOnline && offline.status !== 'ready') {
                void prepareOffline();
            }
        });
    });

    return {
        loaded,
        armies,
        army,
        saved,
        game,
        notStored,
        ui,
        roster,
        mission,
        deployment,
        table,
        online,
        offline,
        canUndo: computed(() => past.value.length > 0),
        supply: computed(() => ({
            used: supplyOnTable(game.value!, table.value),
            pool: supplyPool(game.value!, table.value),
        })),
        waiting: computed(() => waitingUnits(game.value!, table.value)),
        points: computed(() => roundPoints(game.value!, table.value)),
        selected: computed(
            () =>
                roster.value?.units.find((unit) => unit.id === ui.unit) ??
                roster.value?.units[0],
        ),
        nextLabel,
        change,
        undo,
        start,
        resume,
        newSetup,
        chooseArmy,
        showPhase,
        showTab,
        openUnit,
        stepUnit,
        next,
        unitButton,
        setEngaged,
        damage: (unit: PlayUnit, amount: number) =>
            change((g) => damage(g, unit, amount)),
        loseModel: (unit: PlayUnit) => change((g) => loseModel(g, unit)),
        returnModel: (unit: PlayUnit) => change((g) => returnModel(g, unit)),
        heal: (unit: PlayUnit, amount: number) =>
            change((g) => heal(g, unit, amount)),
        takeOff: (unit: PlayUnit) => change((g) => takeOff(g, unit)),
        useCard: (card: PlayCard, ability: CardAbility) =>
            change((g) => useCardAbility(g, card, ability)),
        /** A free ability is used at once; the rest first asks which cards pay. */
        payFor: (unit: PlayUnit, ability: CardAbility) =>
            (ui.sheet = { kind: 'pay', unit, ability }),
        useAbility: (unit: PlayUnit, ability: CardAbility, cards: string[]) => {
            change((g) => useUnitAbility(g, unit, ability, cards));
            ui.sheet = null;
        },
        closeSheet: () => (ui.sheet = null),
    };
}

export type Play = ReturnType<typeof usePlay>;

const KEY: InjectionKey<Play> = Symbol('play');

export const providePlay = (play: Play): void => provide(KEY, play);
export const usePlayMode = (): Play => inject(KEY)!;
