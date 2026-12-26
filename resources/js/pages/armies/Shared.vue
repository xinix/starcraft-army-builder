<script setup lang="ts">
import { Head, Link, router, usePage } from '@inertiajs/vue3';
import { computed, ref } from 'vue';
import { store as addRoute } from '@/actions/App/Http/Controllers/SharedArmyListCopyController';
import ResourceIcon from '@/components/builder/ResourceIcon.vue';
import DeploymentCardTile from '@/components/builder/cards/DeploymentCardTile.vue';
import FactionCard from '@/components/builder/cards/FactionCard.vue';
import MissionCardTile from '@/components/builder/cards/MissionCardTile.vue';
import TacticalCardTile from '@/components/builder/cards/TacticalCardTile.vue';
import UnitCardTile from '@/components/builder/cards/UnitCardTile.vue';
import {
    provideArmyBuilder,
    useArmyBuilder,
} from '@/composables/useArmyBuilder';
import { addDeviceArmy, deviceArmies } from '@/lib/deviceArmies';
import { create as builderRoute } from '@/routes/armies';
import { ARMY_SLOTS } from '@/types/army';
import type {
    ArmyDraft,
    Catalog,
    SavedArmyList,
    SharedInfo,
} from '@/types/army';

/**
 * Public, read-only view of a shared army list. It reuses the builder's card tiles,
 * so a shared list looks exactly like it does in the builder.
 */
const props = defineProps<{
    catalog: Catalog;
    armyList: SavedArmyList;
    shared: SharedInfo;
}>();

const builder = useArmyBuilder(props.catalog, props.armyList);
provideArmyBuilder(builder);

const { draft, rules, faction, limits, gasUsed, mineralsUsed, slots } = builder;

const scale = computed(() => props.catalog.scales[draft.value.scale]);
const slotsUsed = computed(() =>
    ARMY_SLOTS.reduce((sum, slot) => sum + slots.value[slot].used, 0),
);
const slotsTotal = computed(() =>
    ARMY_SLOTS.reduce((sum, slot) => sum + slots.value[slot].total, 0),
);

const cardGroups = computed(() => {
    const groups = new Map<string, number>();
    draft.value.tactical_cards.forEach((slug) =>
        groups.set(slug, (groups.get(slug) ?? 0) + 1),
    );

    return [...groups.entries()].map(([slug, copies]) => ({
        card: rules.card(slug),
        copies,
    }));
});

const unitGroups = computed(() =>
    ARMY_SLOTS.map((slot) => ({
        slot,
        entries: draft.value.units.filter(
            (entry) => rules.unit(entry.unit).army_slot === slot,
        ),
    })).filter((group) => group.entries.length > 0),
);

const updated = computed(() =>
    props.shared.updated_at
        ? new Intl.DateTimeFormat('en-GB', {
              dateStyle: 'short',
              timeStyle: 'short',
          }).format(new Date(props.shared.updated_at))
        : null,
);

const copied = ref(false);

async function copyLink(): Promise<void> {
    await navigator.clipboard.writeText(props.shared.url);
    copied.value = true;
    setTimeout(() => (copied.value = false), 1500);
}

const copyOfArmy = (name: string): ArmyDraft => ({
    name,
    faction: props.armyList.faction,
    scale: props.armyList.scale,
    tactical_cards: [...props.armyList.tactical_cards],
    units: props.armyList.units.map((unit) => ({
        ...unit,
        upgrades: [...unit.upgrades],
    })),
    missions: [...props.armyList.missions],
    deployments: [...props.armyList.deployments],
});

/** Load a copy into the visitor's own builder draft, then open the builder. */
function copyToBuilder(): void {
    localStorage.setItem(
        'army-builder:draft',
        JSON.stringify(copyOfArmy(`${props.armyList.name} (copy)`)),
    );
    router.visit(builderRoute());
}

const page = usePage();
const token = props.shared.url.split('/').pop()!;
const adding = ref(false);
const addedToAccount = ref(false);
const addError = ref('');
const added = computed(
    () =>
        addedToAccount.value ||
        (!page.props.auth.user &&
            deviceArmies.value.some((entry) => entry.key === token)),
);

/** Add a copy to the visitor's own armies: in their account, or on this device without one. */
function addToMyArmies(): void {
    addError.value = '';

    if (!page.props.auth.user) {
        if (
            !addDeviceArmy({
                key: token,
                list: props.armyList.id,
                author: props.shared.author,
                army: copyOfArmy(props.armyList.name),
            })
        ) {
            addError.value =
                'This browser refuses to keep the army. Leave the private window or free up storage and try again.';
        }

        return;
    }

    router.post(
        addRoute.url(token),
        {},
        {
            preserveState: true,
            preserveScroll: true,
            onStart: () => (adding.value = true),
            onSuccess: () => (addedToAccount.value = true),
            onError: (errors) => (addError.value = Object.values(errors)[0]),
            onFinish: () => (adding.value = false),
        },
    );
}
</script>

<template>
    <Head :title="armyList.name" />

    <div class="shared-page">
        <header class="shared-head">
            <div class="shared-intro">
                <div class="cat">Shared army · by {{ shared.author }}</div>
                <h1 class="shared-title">{{ armyList.name }}</h1>
                <div class="line">
                    <span>{{ faction.name }}</span>
                    <span>{{ scale.name }}</span>
                    <span v-if="updated">Updated {{ updated }}</span>
                    <span
                        class="army-status"
                        :class="shared.is_valid ? 'ok' : 'bad'"
                    >
                        {{ shared.is_valid ? 'Valid' : 'Needs changes' }}
                    </span>
                </div>
                <div class="shared-res">
                    <span style="color: var(--mineral)">
                        <ResourceIcon type="minerals" />{{ mineralsUsed
                        }}<small>/{{ limits.minerals }}</small>
                    </span>
                    <span style="color: var(--gas)">
                        <ResourceIcon type="gas" />{{ gasUsed
                        }}<small>/{{ limits.gas }}</small>
                    </span>
                    <span>
                        <ResourceIcon type="slots" />{{ slotsUsed
                        }}<small>/{{ slotsTotal }} slots</small>
                    </span>
                </div>
                <p v-if="addError" class="shared-note bad" role="alert">
                    {{ addError }}
                </p>
                <p v-else-if="added" class="shared-note" role="status">
                    {{
                        page.props.auth.user
                            ? 'This army is in your saved armies.'
                            : 'This army is in My armies on this device. No account needed.'
                    }}
                    Choose Play this army once while you have internet, and it
                    also works without.
                </p>
                <div class="shared-actions">
                    <Link
                        v-if="added || shared.is_own"
                        :href="`${builderRoute.url()}#armies`"
                        class="menu-item"
                    >
                        Open my armies
                    </Link>
                    <button
                        v-else
                        type="button"
                        class="menu-item go"
                        :disabled="adding"
                        @click="addToMyArmies"
                    >
                        Add to my armies
                    </button>
                    <Link :href="shared.play_url" class="menu-item">
                        Play this army
                    </Link>
                    <button
                        type="button"
                        class="menu-item"
                        @click="copyToBuilder"
                    >
                        Copy to my builder
                    </button>
                    <Link :href="shared.print_url" class="menu-item">
                        Print / save as PDF
                    </Link>
                </div>
            </div>

            <aside class="dialog share-card" aria-label="Share this army">
                <img
                    :src="shared.qr_url"
                    alt="QR code for this page"
                    class="share-qr"
                    width="160"
                    height="160"
                />
                <div class="share-side">
                    <label class="tip-label" for="shared-url"
                        >Public link</label
                    >
                    <input
                        id="shared-url"
                        class="list-name share-url"
                        :value="shared.url"
                        readonly
                        @focus="($event.target as HTMLInputElement).select()"
                    />
                    <button type="button" class="menu-item" @click="copyLink">
                        {{ copied ? 'Copied' : 'Copy link' }}
                    </button>
                </div>
            </aside>
        </header>

        <div class="board">
            <div>
                <h2 class="sec-h">Faction</h2>
                <FactionCard :faction="faction" />
            </div>
            <div>
                <section class="sec">
                    <h2 class="sec-h">
                        Tactical cards
                        <span class="meta"
                            >{{ draft.tactical_cards.length }} cards ·
                            {{ gasUsed }} gas</span
                        >
                    </h2>
                    <div v-if="cardGroups.length" class="row">
                        <TacticalCardTile
                            v-for="group in cardGroups"
                            :key="group.card.slug"
                            :card="group.card"
                            :copies="group.copies"
                        />
                    </div>
                    <p v-else class="hint">No tactical cards.</p>
                </section>

                <section class="sec">
                    <h2 class="sec-h">
                        Units
                        <span class="meta"
                            >{{ draft.units.length }} units ·
                            {{ mineralsUsed }} minerals</span
                        >
                    </h2>
                    <div
                        v-for="group in unitGroups"
                        :key="group.slot"
                        class="unitgroup"
                    >
                        <h4 :style="{ color: `var(--${group.slot})` }">
                            <i
                                :style="{ background: `var(--${group.slot})` }"
                            />{{ group.slot }}
                            <span
                                style="color: var(--sc-muted); font-weight: 600"
                            >
                                {{ slots[group.slot].used }} /
                                {{ slots[group.slot].total }} slots
                            </span>
                        </h4>
                        <div class="row">
                            <UnitCardTile
                                v-for="(entry, i) in group.entries"
                                :key="i"
                                :entry="entry"
                            />
                        </div>
                    </div>
                    <p v-if="!unitGroups.length" class="hint">No units.</p>
                </section>

                <section class="sec">
                    <h2 class="sec-h">Mission and deployment cards</h2>
                    <div class="row">
                        <MissionCardTile
                            v-for="slug in draft.missions"
                            :key="slug"
                            :mission="rules.missions.get(slug)!"
                            :scale="draft.scale"
                        />
                        <DeploymentCardTile
                            v-for="slug in draft.deployments"
                            :key="slug"
                            :deployment="rules.deployments.get(slug)!"
                            :scale="scale"
                        />
                    </div>
                </section>
            </div>
        </div>
    </div>
</template>
