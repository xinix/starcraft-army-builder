import { router, usePage } from '@inertiajs/vue3';
import { useStorage } from '@vueuse/core';
import {
    computed,
    inject,
    onMounted,
    onUnmounted,
    provide,
    reactive,
    ref,
    watch,
} from 'vue';
import type { InjectionKey, Ref } from 'vue';
import {
    destroy as stopSharingRoute,
    store as shareRoute,
} from '@/actions/App/Http/Controllers/ArmyListShareController';
import { store as duplicateRoute } from '@/actions/App/Http/Controllers/ArmyListDuplicateController';
import { draft as draftPrintRoute } from '@/actions/App/Http/Controllers/ArmyListPrintController';
import {
    destroy as destroyArmyList,
    edit as editArmyList,
    store as storeArmyList,
    update as updateArmyList,
} from '@/actions/App/Http/Controllers/ArmyListController';
import { GRID_CODES } from '@/composables/useKeyboardLayout';
import { createArmyRules, isAllowed } from '@/lib/armyRules';
import {
    deploymentCards,
    missionCards,
    tacticalCards,
    unitCards,
} from '@/lib/cardArt';
import type { CardView } from '@/lib/cardArt';
import { encodeDraft } from '@/lib/draftLink';
import { deviceArmies, loadDeviceArmies } from '@/lib/deviceArmies';
import type { DeviceArmy } from '@/lib/deviceArmies';
import { presetDraft } from '@/lib/presets';
import { login, scan as scanRoute } from '@/routes';
import { create as newArmyRoute, play as playRoute } from '@/routes/armies';
import { play as draftPlayRoute } from '@/routes/armies/draft';
import { RACES } from '@/types/army';
import type {
    ArmyDraft,
    ArmyListSummary,
    Deployment,
    Faction,
    Mission,
    TacticalCard,
    Unit,
    UnitComposition,
    UnitUpgrade,
    ArmySlot,
    BuilderStep,
    Catalog,
    EngagementScale,
    Race,
    SavedArmyList,
    PresetArmy,
} from '@/types/army';

export const STEPS: { key: BuilderStep; label: string; hotkey: string }[] = [
    { key: 'faction', label: 'Faction', hotkey: 'F1' },
    { key: 'buildings', label: 'Buildings', hotkey: 'F2' },
    { key: 'recruit', label: 'Recruit', hotkey: 'F3' },
    { key: 'scenario', label: 'Scenario', hotkey: 'F4' },
];

/** Cells 0-12 hold cards; 13 (V on QWERTY) pages or switches; 14 (B) moves on. */
const CARDS_PER_PAGE = 13;

export type CommandIcon =
    | Race
    | ArmySlot
    | 'faction'
    | 'building'
    | 'scale'
    | 'squad'
    | 'upgrade'
    | 'mission'
    | 'map';

/** The card behind a command, shown in full in the command card tooltip. */
export type CommandDetail =
    | { kind: 'race'; race: Race }
    | { kind: 'faction'; faction: Faction }
    | { kind: 'scale'; scale: EngagementScale }
    | { kind: 'tactical'; card: TacticalCard }
    | { kind: 'unit'; unit: Unit }
    | { kind: 'composition'; unit: Unit; composition: UnitComposition }
    | { kind: 'upgrade'; unit: Unit; upgrade: UnitUpgrade; position: number }
    | { kind: 'mission'; mission: Mission }
    | { kind: 'deployment'; deployment: Deployment };

export type Command = {
    label: string;
    detail?: CommandDetail;
    title: string;
    icon?: CommandIcon;
    description?: string;
    error?: string | null;
    cost?: { minerals?: number; gas?: number };
    count?: number;
    slot?: ArmySlot;
    active?: boolean;
    blocked?: boolean;
    locked?: boolean;
    variant?: 'nav' | 'back';
    run: () => void;
};

export type Selection =
    | { kind: 'card'; index: number }
    | { kind: 'unit'; index: number }
    | { kind: 'mission'; slug: string }
    | { kind: 'deployment'; slug: string };

const DRAFT_KEY = 'army-builder:draft';

/** The step to reopen on after the first save of a new army remounts the builder as the saved list. */
let stepAfterCreate: BuilderStep | null = null;

export function useArmyBuilder(catalog: Catalog, saved: SavedArmyList | null) {
    const rules = createArmyRules(catalog);
    const page = usePage();

    const defaultDraft = (): ArmyDraft => ({
        name: 'New army',
        faction: catalog.factions[0].slug,
        scale: 'standard',
        tactical_cards: [],
        units: [],
        missions: [],
        deployments: [],
    });

    /** New lists survive a reload (and the trip to the login page) in localStorage. */
    // Props are reactive proxies, which structuredClone() rejects; the list is plain JSON, so copy it that way.
    const draft: Ref<ArmyDraft> = saved
        ? ref(JSON.parse(JSON.stringify(saved)) as ArmyDraft)
        : useStorage<ArmyDraft>(DRAFT_KEY, defaultDraft(), undefined, {
              mergeDefaults: true,
          });

    sanitise(draft.value);
    stepAfterCreate = null;

    const state = reactive({
        step: (saved
            ? (stepAfterCreate ?? 'recruit')
            : 'faction') as BuilderStep,
        selection: null as Selection | null,
        page: 0,
        unitMode: false,
        scenarioTab: 'mission' as 'mission' | 'deployment',
        saving: false,
        serverErrors: [] as string[],
        flash: null as number | null,
        dialog: null as
            | 'menu'
            | 'armies'
            | 'device'
            | 'presets'
            | 'share'
            | 'card'
            | null,
        /** Cards shown in the card viewer: the selected card first, then its tokens. */
        cards: [] as CardView[],
        /** The card behind the hovered command: I shows that card while its tooltip is open. */
        hovered: null as CommandDetail | null,
        loadingLists: false,
        shareListId: null as number | null,
        shareReturn: null as 'menu' | 'armies' | null,
    });

    const toastMessage = ref<{ text: string; ok: boolean } | null>(null);
    let toastTimer: ReturnType<typeof setTimeout> | undefined;

    function toast(text: string, ok = false): void {
        toastMessage.value = { text, ok };
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => (toastMessage.value = null), 1800);
    }

    /** Drop anything a stored draft references that is no longer in the catalog. */
    function sanitise(d: ArmyDraft): void {
        if (!rules.factions.has(d.faction)) {
            Object.assign(d, defaultDraft());
        }

        d.tactical_cards = d.tactical_cards.filter((slug) =>
            rules.cards.has(slug),
        );
        d.units = d.units.filter(
            (u) =>
                rules.units.has(u.unit) && rules.composition(u) !== undefined,
        );
        d.missions = d.missions.filter((slug) => rules.missions.has(slug));
        d.deployments = d.deployments.filter((slug) =>
            rules.deployments.has(slug),
        );
    }

    const faction = computed(() => rules.faction(draft.value));
    const race = computed(() => faction.value.race);
    const limits = computed(() => rules.limits(draft.value));
    const gasUsed = computed(() => rules.gasUsed(draft.value));
    const mineralsUsed = computed(() => rules.mineralsUsed(draft.value));
    const slots = computed(() => rules.slots(draft.value));
    const unitsWithoutSlot = computed(() =>
        rules.unitsWithoutSlot(draft.value),
    );
    const requirement = computed(() => rules.requirement(draft.value));
    const errors = computed(() => rules.errors(draft.value));

    const selectedUnit = computed(() =>
        state.selection?.kind === 'unit'
            ? draft.value.units[state.selection.index]
            : undefined,
    );

    // Other pages use the colours of the race the player last worked on.
    // useStorage keeps every reader in this tab (such as GameLayout) in step.
    const storedRace = useStorage<Race>('army-builder:race', 'terran');
    watch(race, (value) => (storedRace.value = value), { immediate: true });

    watch(
        () => state.step,
        () => {
            state.page = 0;
            state.unitMode = false;
            state.selection = null;
        },
    );

    // ---------------------------------------------------------------- actions

    function goTo(step: BuilderStep): void {
        state.step = step;
    }

    function setRace(value: Race): void {
        if (race.value === value) {
            return;
        }

        const first = catalog.factions.find((f) => f.race === value)!;

        if (draft.value.tactical_cards.length || draft.value.units.length) {
            toast('Army cleared: new race selected');
        }

        Object.assign(draft.value, {
            faction: first.slug,
            tactical_cards: [],
            units: [],
        });
    }

    function setFaction(slug: string): void {
        if (draft.value.faction === slug) {
            return;
        }

        draft.value.faction = slug;
        const f = faction.value;
        const before =
            draft.value.tactical_cards.length + draft.value.units.length;

        draft.value.tactical_cards = draft.value.tactical_cards.filter(
            (s) =>
                rules.cardBlock(
                    { ...draft.value, tactical_cards: [] },
                    rules.card(s),
                ) === null,
        );
        draft.value.units = draft.value.units.filter((u) =>
            isAllowed(rules.unit(u.unit), f),
        );

        const removed =
            before -
            draft.value.tactical_cards.length -
            draft.value.units.length;

        if (removed > 0) {
            toast(`${removed} card(s) removed: not allowed for ${f.name}`);
        }
    }

    function setScale(scale: EngagementScale): void {
        draft.value.scale = scale;
        const kept = draft.value.deployments.filter(
            (slug) => rules.deployments.get(slug)!.scale === scale,
        );

        if (kept.length !== draft.value.deployments.length) {
            toast('Deployment cards removed: other scale');
            draft.value.deployments = kept;
        } else if (gasUsed.value > limits.value.gas) {
            toast(
                `Over the vespene gas limit (${gasUsed.value}/${limits.value.gas})`,
            );
        } else if (mineralsUsed.value > limits.value.minerals) {
            toast(
                `Over the mineral limit (${mineralsUsed.value}/${limits.value.minerals})`,
            );
        }
    }

    function addCard(slug: string): void {
        const reason = rules.cardBlock(draft.value, rules.card(slug));

        if (reason) {
            return toast(reason);
        }

        draft.value.tactical_cards.push(slug);
        state.selection = {
            kind: 'card',
            index: draft.value.tactical_cards.length - 1,
        };
    }

    function addUnit(slug: string): void {
        const unit = rules.unit(slug);
        const reason = rules.unitBlock(draft.value, unit);

        if (reason) {
            return toast(reason);
        }

        // Largest composition that still fits the slots and minerals, else the smallest.
        const slot = slots.value[unit.army_slot];
        const free = limits.value.minerals - mineralsUsed.value;
        const fitting = unit.compositions.filter(
            (c) => slot.used + c.supply <= slot.total && c.mineral_cost <= free,
        );
        const composition = fitting[0] ?? unit.compositions[0];

        draft.value.units.push({
            unit: slug,
            composition: composition.id,
            upgrades: [],
        });
        state.selection = { kind: 'unit', index: draft.value.units.length - 1 };
    }

    function setComposition(compositionId: number): void {
        const entry = selectedUnit.value;

        if (!entry || entry.composition === compositionId) {
            return;
        }

        const previous = entry.composition;
        const before = { minerals: mineralsUsed.value, slots: slots.value };
        entry.composition = compositionId;
        const slot = slots.value[rules.unit(entry.unit).army_slot];

        if (
            slot.used > slot.total &&
            slot.used > before.slots[rules.unit(entry.unit).army_slot].used
        ) {
            entry.composition = previous;

            return toast(
                `Not enough ${rules.unit(entry.unit).army_slot} slots.`,
            );
        }

        if (
            mineralsUsed.value > limits.value.minerals &&
            mineralsUsed.value > before.minerals
        ) {
            entry.composition = previous;

            return toast('Not enough minerals.');
        }
    }

    function toggleUpgrade(upgradeId: number): void {
        const entry = selectedUnit.value;

        if (!entry) {
            return;
        }

        const index = entry.upgrades.indexOf(upgradeId);

        if (index >= 0) {
            entry.upgrades.splice(index, 1);

            return;
        }

        entry.upgrades.push(upgradeId);

        if (mineralsUsed.value > limits.value.minerals) {
            entry.upgrades.pop();
            toast('Not enough minerals.');
        }
    }

    /** Add a copy of the selected unit, same composition and upgrades, right after it, and select the copy. */
    function duplicateSelected(): void {
        const selection = state.selection;
        const entry = selectedUnit.value;

        if (selection?.kind !== 'unit' || !entry) {
            return;
        }

        const unit = rules.unit(entry.unit);

        if (unit.is_unique) {
            return toast('Unique: already in the army.');
        }

        const at = selection.index + 1;
        draft.value.units.splice(at, 0, {
            unit: entry.unit,
            composition: entry.composition,
            upgrades: [...entry.upgrades],
        });
        const slot = slots.value[unit.army_slot];

        if (slot.used > slot.total) {
            draft.value.units.splice(at, 1);

            return toast(`Not enough ${unit.army_slot} slots.`);
        }

        if (mineralsUsed.value > limits.value.minerals) {
            draft.value.units.splice(at, 1);

            return toast(
                `Not enough minerals (copy costs ${rules.unitCost(entry)}).`,
            );
        }

        state.selection = { kind: 'unit', index: at };
        state.unitMode = true;
    }

    function toggleScenarioCard(
        kind: 'mission' | 'deployment',
        slug: string,
    ): void {
        const list =
            kind === 'mission' ? draft.value.missions : draft.value.deployments;
        const label = kind === 'mission' ? 'Mission' : 'Deployment';
        const index = list.indexOf(slug);

        if (index >= 0) {
            list.splice(index, 1);
            state.selection = null;

            return;
        }

        if (
            kind === 'deployment' &&
            rules.deployments.get(slug)!.scale !== draft.value.scale
        ) {
            return toast(
                `That side is for ${catalog.scales[rules.deployments.get(slug)!.scale].name} games.`,
            );
        }

        if (list.length >= 2) {
            return toast(`You bring 2 ${label} cards. Remove one first.`);
        }

        list.push(slug);
        state.selection = { kind, slug };
    }

    function removeSelected(): void {
        const selection = state.selection;

        if (!selection) {
            return;
        }

        if (selection.kind === 'card') {
            draft.value.tactical_cards.splice(selection.index, 1);

            if (unitsWithoutSlot.value.size > 0) {
                toast('Slots over capacity: some units no longer fit');
            }
        } else if (selection.kind === 'unit') {
            draft.value.units.splice(selection.index, 1);
        } else {
            return toggleScenarioCard(selection.kind, selection.slug);
        }

        state.selection = null;
        state.unitMode = false;
    }

    function select(selection: Selection | null): void {
        const same =
            JSON.stringify(selection) === JSON.stringify(state.selection);
        state.selection = same ? null : selection;
        state.unitMode = state.selection?.kind === 'unit';
    }

    function selectables(): Selection[] {
        switch (state.step) {
            case 'buildings':
                return draft.value.tactical_cards.map((_, index) => ({
                    kind: 'card',
                    index,
                }));
            case 'recruit':
                return draft.value.units.map((_, index) => ({
                    kind: 'unit',
                    index,
                }));
            case 'scenario':
                return [
                    ...draft.value.missions.map((slug) => ({
                        kind: 'mission' as const,
                        slug,
                    })),
                    ...draft.value.deployments.map((slug) => ({
                        kind: 'deployment' as const,
                        slug,
                    })),
                ];
            default:
                return [];
        }
    }

    function cycleSelection(direction: 1 | -1): void {
        const list = selectables();

        if (!list.length) {
            return;
        }

        const current = list.findIndex(
            (s) => JSON.stringify(s) === JSON.stringify(state.selection),
        );
        state.selection =
            list[(current + direction + list.length) % list.length];
        state.unitMode = state.selection.kind === 'unit';
    }

    function back(): void {
        if (state.unitMode || state.selection) {
            state.selection = null;
            state.unitMode = false;

            return;
        }

        const index = STEPS.findIndex((s) => s.key === state.step);

        if (index > 0) {
            goTo(STEPS[index - 1].key);
        }
    }

    // ------------------------------------------------------- menu and dialogs

    /** Saved lists arrive as an optional prop, loaded when the Saved armies window opens. */
    const savedLists = computed(
        () => (page.props.armyLists as ArmyListSummary[] | undefined) ?? [],
    );
    const currentListId = saved?.id ?? null;
    /** The list as the server has it, to tell whether the builder holds unsaved changes. */
    let savedDraft = saved ? JSON.stringify(saved) : null;
    const listLimit = computed(
        () => (page.props.armyListLimit as number | undefined) ?? null,
    );

    function refreshSavedLists(): void {
        state.loadingLists = true;
        router.reload({
            only: ['armyLists'],
            onFinish: () => (state.loadingLists = false),
        });
    }

    function openDialog(
        dialog: 'menu' | 'armies' | 'device' | 'presets' | null,
    ): void {
        state.dialog = dialog;

        if (dialog === 'armies' && page.props.auth.user) {
            refreshSavedLists();
        }
    }

    /** Deployment names by slug, to name the layout on the other side of a card. */
    const deploymentNames = Object.fromEntries(
        catalog.deployments.map((d) => [d.slug, d.name]),
    );

    /** Scenario step: show Archon's printed mission and deployment cards instead of the summaries. */
    const scenarioCardArt = useStorage<boolean>(
        'army-builder:scenario-cards',
        false,
    );

    /** Archon's printed cards for the selection, or for the faction card when nothing is selected. */
    const selectionCards = computed((): CardView[] => {
        const selection = state.selection;

        if (selection?.kind === 'unit') {
            const entry = draft.value.units[selection.index];

            return entry ? unitCards(rules.unit(entry.unit)) : [];
        }

        if (selection?.kind === 'mission') {
            const mission = rules.missions.get(selection.slug);

            return mission ? missionCards(mission, draft.value.scale) : [];
        }

        if (selection?.kind === 'deployment') {
            const deployment = rules.deployments.get(selection.slug);

            return deployment
                ? deploymentCards(deployment, deploymentNames)
                : [];
        }

        if (selection?.kind === 'card') {
            const slug = draft.value.tactical_cards[selection.index];

            return slug ? tacticalCards(rules.card(slug)) : [];
        }

        return faction.value ? tacticalCards(faction.value, 'faction') : [];
    });

    /** Archon's printed cards behind a command: units, tactical cards and faction cards have one. */
    function commandCards(
        detail: CommandDetail | null | undefined,
    ): CardView[] {
        switch (detail?.kind) {
            case 'unit':
            case 'composition':
            case 'upgrade':
                return unitCards(detail.unit);
            case 'tactical':
                return tacticalCards(detail.card);
            case 'faction':
                return tacticalCards(detail.faction, 'faction');
            case 'mission':
                return missionCards(detail.mission, draft.value.scale);
            case 'deployment':
                return deploymentCards(detail.deployment, deploymentNames);
            default:
                return [];
        }
    }

    /** Show printed cards in the card viewer: the hovered command's card, else the selection's. Esc closes it. */
    function viewCards(
        cards: CardView[] = commandCards(state.hovered).length
            ? commandCards(state.hovered)
            : selectionCards.value,
    ): void {
        if (!cards.length) {
            return;
        }

        state.cards = cards;
        state.dialog = 'card';
    }

    /** Open the share window for a saved list; Esc returns to where it was opened from. */
    function openShare(id: number): void {
        state.shareReturn = state.dialog === 'armies' ? 'armies' : 'menu';
        state.shareListId = id;
        state.dialog = 'share';
        refreshSavedLists();
    }

    const shareOptions = {
        preserveState: true,
        preserveScroll: true,
        onSuccess: () => refreshSavedLists(),
    };

    function createShareLink(id: number): void {
        router.post(shareRoute.url(id), {}, shareOptions);
    }

    function stopSharing(id: number): void {
        router.delete(stopSharingRoute.url(id), shareOptions);
    }

    function newArmy(): void {
        localStorage.removeItem(DRAFT_KEY);
        router.visit(newArmyRoute());
    }

    /** Open an army as a new, unsaved one; it replaces the current unsaved draft, like New army. */
    function openAsNew(army: ArmyDraft): void {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(army));
        state.dialog = null;
        router.visit(newArmyRoute());
    }

    const loadPreset = (preset: PresetArmy): void =>
        openAsNew(presetDraft(preset, catalog));

    /** Armies added from a shared link without an account, without cards that have left the catalog. */
    const onDevice = computed(() =>
        deviceArmies.value.map((entry): DeviceArmy => {
            const army = JSON.parse(JSON.stringify(entry.army)) as ArmyDraft;
            sanitise(army);

            return { ...entry, army };
        }),
    );

    const loadDeviceArmy = (entry: DeviceArmy): void => openAsNew(entry.army);

    function scanArmy(): void {
        state.dialog = null;
        router.visit(scanRoute());
    }

    /** Print the army in the builder without saving it; the draft stays in localStorage for the way back. */
    function printDraft(): void {
        state.dialog = null;
        router.visit(
            draftPrintRoute.url({ query: { army: encodeDraft(draft.value) } }),
            {
                onError: (bag: Record<string, string>) =>
                    toast(
                        Object.values(bag)[0] ??
                            'The army list could not be printed.',
                    ),
            },
        );
    }

    /** Open play mode with the army in the builder: the saved list, or the draft without saving it. */
    function playArmy(): void {
        state.dialog = null;

        if (saved && JSON.stringify(draft.value) === savedDraft) {
            router.visit(playRoute(saved.id));

            return;
        }

        playUnsaved(draft.value);
    }

    /** `list` is the shared list the army came from, if any. */
    function playUnsaved(army: ArmyDraft, list?: number): void {
        state.dialog = null;
        router.visit(
            draftPlayRoute.url({ query: { army: encodeDraft(army), list } }),
            {
                onError: (bag: Record<string, string>) =>
                    toast(
                        Object.values(bag)[0] ??
                            'This army could not be opened.',
                    ),
            },
        );
    }

    function loadArmyList(id: number): void {
        state.dialog = null;
        router.visit(editArmyList(id));
    }

    /** Copy a saved list into a new one; the Saved armies window stays open. */
    function duplicateArmyList(id: number): void {
        router.post(duplicateRoute.url(id), {}, shareOptions);
    }

    function deleteArmyList(id: number): void {
        const isOpen = id === currentListId;

        // Deleting the open list lands on a fresh builder; otherwise keep the open list as it is.
        router.delete(destroyArmyList.url(id), {
            preserveState: !isOpen,
            preserveScroll: true,
            onSuccess: () => {
                if (!isOpen) {
                    refreshSavedLists();
                }
            },
        });
    }

    /** Show server flash messages in the game-style message line. */
    let stopFlash: (() => void) | undefined;

    onMounted(() => {
        loadDeviceArmies();

        // The page of a shared army links here once that army is added.
        if (window.location.hash === '#armies') {
            openDialog(page.props.auth.user ? 'armies' : 'device');
        }

        stopFlash = router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash as
                | { toast?: { type: string; message: string } }
                | undefined;

            if (flash?.toast) {
                toast(flash.toast.message, flash.toast.type === 'success');
            }
        });
    });

    onUnmounted(() => stopFlash?.());

    function save(): void {
        if (errors.value.length) {
            return toast(errors.value[0]);
        }

        if (!page.props.auth.user) {
            toast('Log in to save. Your army is kept in this browser.');
            router.visit(login());

            return;
        }

        state.saving = true;
        const sent = JSON.stringify(draft.value);
        const options = {
            preserveScroll: true,
            onError: (bag: Record<string, string>) => {
                state.serverErrors = Object.values(bag);
                toast(
                    state.serverErrors[0] ??
                        'The army list could not be saved.',
                );
            },
            onSuccess: () => {
                state.serverErrors = [];
                savedDraft = sent;

                if (!saved) {
                    localStorage.removeItem(DRAFT_KEY);
                }
            },
            onFinish: () => (state.saving = false),
        };

        if (saved) {
            router.put(updateArmyList.url(saved.id), draft.value, options);
        } else {
            // The server answers with the saved list's edit page. Remount the builder there, as loading a
            // list does, so it holds that list: with the state kept, the next save would create another copy.
            stepAfterCreate = state.step;
            router.post(storeArmyList.url(), draft.value, {
                ...options,
                preserveState: 'errors',
                // The remounted builder reads stepAfterCreate after this runs, so only a failed save clears it here.
                onError: (bag: Record<string, string>) => {
                    stepAfterCreate = null;
                    options.onError(bag);
                },
            });
        }
    }

    // ----------------------------------------------------------- command card

    function paged<T>(list: T[]): { items: T[]; pages: number; page: number } {
        const pages = Math.max(1, Math.ceil(list.length / CARDS_PER_PAGE));
        const current = Math.min(state.page, pages - 1);

        return {
            items: list.slice(
                current * CARDS_PER_PAGE,
                (current + 1) * CARDS_PER_PAGE,
            ),
            pages,
            page: current,
        };
    }

    const pageCommand = (
        pages: number,
        current: number,
        label: string,
    ): Command => ({
        label: `PG ${current + 1}/${pages}`,
        title: `More ${label}`,
        variant: 'nav',
        run: () => (state.page = (current + 1) % pages),
    });

    const backCommand = (step: BuilderStep, title: string): Command => ({
        label: 'BACK',
        title,
        description: 'Esc',
        variant: 'back',
        run: () => goTo(step),
    });

    function factionCommands(cells: (Command | null)[]): void {
        RACES.forEach((r, i) => {
            cells[i] = {
                label: r.charAt(0).toUpperCase(),
                title: r.charAt(0).toUpperCase() + r.slice(1),
                icon: r,
                detail: { kind: 'race', race: r },
                active: race.value === r,
                run: () => setRace(r),
            };
        });

        catalog.factions
            .filter((f) => f.race === race.value)
            .forEach((f, i) => {
                cells[5 + i] = {
                    label: f.abbreviation,
                    title: f.name,
                    icon: 'faction',
                    detail: { kind: 'faction', faction: f },
                    active: draft.value.faction === f.slug,
                    description: `Tags: ${f.tags.join(', ')}`,
                    run: () => setFaction(f.slug),
                };
            });

        (Object.keys(catalog.scales) as EngagementScale[]).forEach(
            (scale, i) => {
                const info = catalog.scales[scale];
                cells[10 + i] = {
                    label: info.minerals >= 2000 ? '2K' : '1K',
                    title: info.name,
                    icon: 'scale',
                    detail: { kind: 'scale', scale },
                    active: draft.value.scale === scale,
                    cost: { minerals: info.minerals, gas: info.gas },
                    description: `Up to ${info.minerals} minerals and ${info.gas} vespene gas.`,
                    run: () => setScale(scale),
                };
            },
        );

        cells[14] = {
            label: 'NEXT',
            title: 'Continue to buildings',
            variant: 'nav',
            run: () => goTo('buildings'),
        };
    }

    function buildingCommands(cells: (Command | null)[]): void {
        const required = faction.value.required_card?.category;
        const available = catalog.tactical_cards
            .filter(
                (c) =>
                    c.race === race.value &&
                    rules
                        .cardBlock({ ...draft.value, tactical_cards: [] }, c)
                        ?.startsWith('Requires') !== true,
            )
            .filter((c) => c.category === 'tactical' || c.category === required)
            .sort(
                (a, b) =>
                    Number(b.category === required) -
                    Number(a.category === required),
            );
        const { items, pages, page: current } = paged(available);

        items.forEach((c, i) => {
            const count = draft.value.tactical_cards.filter(
                (s) => s === c.slug,
            ).length;
            const reason = rules.cardBlock(draft.value, c);
            cells[i] = {
                label: c.abbreviation,
                title: c.name,
                icon: 'building',
                detail: { kind: 'tactical', card: c },
                count,
                active: count > 0,
                blocked: reason !== null && !(c.is_unique && count > 0),
                cost: { gas: c.gas_cost },
                description:
                    c.category === 'tactical'
                        ? undefined
                        : `${c.category} card`,
                error: reason,
                run: () => addCard(c.slug),
            };
        });

        cells[13] =
            pages > 1
                ? pageCommand(pages, current, 'cards')
                : backCommand('faction', 'Back to faction');
        cells[14] = {
            label: 'NEXT',
            title: 'Continue to recruit',
            variant: 'nav',
            error:
                requirement.value && !requirement.value.met
                    ? `${faction.value.name} must include exactly ${requirement.value.count} ${requirement.value.category} card.`
                    : null,
            run: () =>
                requirement.value && !requirement.value.met
                    ? toast(
                          `${faction.value.name} must include exactly ${requirement.value.count} ${requirement.value.category} card.`,
                      )
                    : goTo('recruit'),
        };
    }

    function unitModeCommands(cells: (Command | null)[]): void {
        const entry = selectedUnit.value!;
        const unit = rules.unit(entry.unit);
        const position = unit.compositions.findIndex(
            (c) => c.id === entry.composition,
        );

        unit.compositions.forEach((c, i) => {
            cells[i] = {
                label: `${c.models}×`,
                title: `${c.models} models · supply ${c.supply}`,
                icon: 'squad',
                detail: { kind: 'composition', unit, composition: c },
                active: entry.composition === c.id,
                cost: { minerals: c.mineral_cost },
                description: `Fills ${c.supply} ${unit.army_slot} slot(s).`,
                run: () => setComposition(c.id),
            };
        });

        // Cells 5-11 hold upgrades (no unit has more than 6); 12 duplicates the unit.
        unit.upgrades.slice(0, 7).forEach((u, i) => {
            const words = u.name.split(/[\s–]+/);
            cells[5 + i] = {
                label: (words.length > 1
                    ? words.map((w) => w[0]).join('')
                    : u.name
                )
                    .slice(0, 3)
                    .toUpperCase(),
                title: u.name,
                icon: 'upgrade',
                detail: { kind: 'upgrade', unit, upgrade: u, position },
                active: entry.upgrades.includes(u.id),
                cost: { minerals: u.costs[position] ?? u.costs[0] },
                description: u.replaces
                    ? `Replaces: ${u.replaces}`
                    : 'Applies to every model in the unit.',
                run: () => toggleUpgrade(u.id),
            };
        });

        const slot = slots.value[unit.army_slot];
        const supply = unit.compositions[position]?.supply ?? 0;
        const copyCost = rules.unitCost(entry);
        const duplicateBlock = unit.is_unique
            ? 'Unique: already in the army.'
            : slot.used + supply > slot.total
              ? `Not enough ${unit.army_slot} slots.`
              : mineralsUsed.value + copyCost > limits.value.minerals
                ? 'Not enough minerals.'
                : null;
        cells[12] = {
            label: 'DUP',
            title: 'Duplicate unit',
            icon: unit.army_slot,
            description: entry.upgrades.length
                ? `Adds a copy with the same models and ${entry.upgrades.length} upgrade(s).`
                : 'Adds a copy with the same models.',
            cost: { minerals: copyCost },
            blocked: duplicateBlock !== null,
            error: duplicateBlock,
            run: duplicateSelected,
        };
        cells[13] = {
            label: 'DEL',
            title: 'Dismiss unit',
            description: 'Delete',
            variant: 'back',
            run: removeSelected,
        };
        cells[14] = {
            label: 'DONE',
            title: 'Back to the unit list',
            description: 'Esc',
            variant: 'nav',
            run: () => {
                state.unitMode = false;
                state.selection = null;
            },
        };
    }

    function recruitCommands(cells: (Command | null)[]): void {
        const f = faction.value;
        // The faction's own units first, then units a faction passive lets in from another race.
        const available = catalog.units
            .filter((u) => isAllowed(u, f))
            .sort(
                (a, b) => Number(a.race !== f.race) - Number(b.race !== f.race),
            );
        const { items, pages, page: current } = paged(available);

        items.forEach((u, i) => {
            const count = draft.value.units.filter(
                (e) => e.unit === u.slug,
            ).length;
            const reason = rules.unitBlock(draft.value, u);
            cells[i] = {
                label: u.abbreviation,
                title: u.name,
                icon: u.army_slot,
                detail: { kind: 'unit', unit: u },
                slot: u.army_slot,
                count,
                active: count > 0,
                blocked: reason !== null && !(u.is_unique && count > 0),
                cost: { minerals: u.compositions[0].mineral_cost },
                description: `${u.army_slot.toUpperCase()} · ${u.compositions
                    .map(
                        (c) =>
                            `${c.models} models (${c.supply} slot${c.supply > 1 ? 's' : ''}) ${c.mineral_cost}`,
                    )
                    .join(' / ')}`,
                error: reason,
                run: () => addUnit(u.slug),
            };
        });

        cells[13] =
            pages > 1
                ? pageCommand(pages, current, 'units')
                : backCommand('buildings', 'Back to buildings');
        cells[14] = {
            label: 'NEXT',
            title: 'Continue to scenario',
            variant: 'nav',
            run: () => goTo('scenario'),
        };
    }

    function scenarioCommands(cells: (Command | null)[]): void {
        if (state.scenarioTab === 'mission') {
            catalog.missions.forEach((m, i) => {
                const side = m.sides[draft.value.scale];
                const active = draft.value.missions.includes(m.slug);
                cells[i] = {
                    label: m.abbreviation,
                    title: m.name,
                    icon: 'mission',
                    detail: { kind: 'mission', mission: m },
                    active,
                    blocked: !active && draft.value.missions.length >= 2,
                    description: side
                        ? `Starting supply ${side.starting_supply}, +${side.supply_per_round} per round, ${side.game_length} rounds.`
                        : undefined,
                    error:
                        !active && draft.value.missions.length >= 2
                            ? 'You bring 2 Mission cards. Remove one first.'
                            : null,
                    run: () => toggleScenarioCard('mission', m.slug),
                };
            });
        } else {
            catalog.deployments
                .filter((d) => d.scale === draft.value.scale)
                .forEach((d, i) => {
                    const active = draft.value.deployments.includes(d.slug);
                    cells[i] = {
                        label: d.abbreviation,
                        title: d.name,
                        icon: 'map',
                        detail: { kind: 'deployment', deployment: d },
                        active,
                        blocked: !active && draft.value.deployments.length >= 2,
                        description: `${d.markers} mission markers.`,
                        error:
                            !active && draft.value.deployments.length >= 2
                                ? 'You bring 2 Deployment cards. Remove one first.'
                                : null,
                        run: () => toggleScenarioCard('deployment', d.slug),
                    };
                });
        }

        cells[12] = {
            label: 'CARDS',
            title: scenarioCardArt.value
                ? 'Show card summaries'
                : 'Show the printed cards',
            variant: 'nav',
            active: scenarioCardArt.value,
            description:
                'Switch the board between summaries and the printed mission and deployment cards.',
            run: () => (scenarioCardArt.value = !scenarioCardArt.value),
        };

        const toDeployments = state.scenarioTab === 'mission';
        cells[13] = {
            label: toDeployments ? 'DEPLY' : 'MISSN',
            title: toDeployments
                ? `Show deployment cards (${draft.value.deployments.length}/2)`
                : `Show mission cards (${draft.value.missions.length}/2)`,
            variant: 'nav',
            run: () =>
                (state.scenarioTab = toDeployments ? 'deployment' : 'mission'),
        };
        cells[14] = {
            label: state.saving ? '…' : 'SAVE',
            title: 'Save army list',
            variant: 'nav',
            error: errors.value[0] ?? null,
            run: save,
        };
    }

    const commands = computed<(Command | null)[]>(() => {
        const cells: (Command | null)[] = Array(15).fill(null);

        switch (state.step) {
            case 'faction':
                factionCommands(cells);
                break;
            case 'buildings':
                buildingCommands(cells);
                break;
            case 'recruit':
                if (state.unitMode && selectedUnit.value) {
                    unitModeCommands(cells);
                } else {
                    recruitCommands(cells);
                }
                break;
            case 'scenario':
                scenarioCommands(cells);
                break;
        }

        return cells;
    });

    let flashTimer: ReturnType<typeof setTimeout> | undefined;

    /** Run a command card cell, flashing the button like a keypress in the game. */
    function runCommand(index: number): void {
        const command = commands.value[index];

        if (!command) {
            return;
        }

        state.flash = index;
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => (state.flash = null), 250);
        command.run();
    }

    /** Run the command on a grid key, by position (`KeyboardEvent.code`) so every keyboard layout gets the same grid. */
    function runHotkey(code: string): void {
        const index = (GRID_CODES as readonly string[]).indexOf(code);

        if (index >= 0) {
            runCommand(index);
        }
    }

    return {
        catalog,
        rules,
        scenarioCardArt,
        draft,
        state,
        toastMessage,
        faction,
        race,
        limits,
        gasUsed,
        mineralsUsed,
        slots,
        unitsWithoutSlot,
        requirement,
        errors,
        selectedUnit,
        commands,
        goTo,
        setRace,
        setFaction,
        setScale,
        addCard,
        addUnit,
        setComposition,
        toggleUpgrade,
        toggleScenarioCard,
        duplicateSelected,
        removeSelected,
        select,
        cycleSelection,
        back,
        save,
        runCommand,
        runHotkey,
        selectionCards,
        viewCards,
        commandCards,
        toast,
        savedLists,
        currentListId,
        openDialog,
        openShare,
        createShareLink,
        stopSharing,
        listLimit,
        newArmy,
        loadArmyList,
        onDevice,
        loadDeviceArmy,
        playUnsaved,
        scanArmy,
        loadPreset,
        printDraft,
        playArmy,
        duplicateArmyList,
        deleteArmyList,
    };
}

export type ArmyBuilder = ReturnType<typeof useArmyBuilder>;

const builderKey: InjectionKey<ArmyBuilder> = Symbol('army-builder');

export function provideArmyBuilder(builder: ArmyBuilder): void {
    provide(builderKey, builder);
}

/** The builder provided by pages/armies/Builder.vue. */
export function useBuilder(): ArmyBuilder {
    const builder = inject(builderKey);

    if (!builder) {
        throw new Error(
            'useBuilder() must be used inside the army builder page.',
        );
    }

    return builder;
}
