<script setup lang="ts">
import { Head, router } from '@inertiajs/vue3';
import { useEventListener } from '@vueuse/core';
import { computed } from 'vue';
import { statCards, tokenCard } from '@/lib/armySheet';
import type { StatCard } from '@/lib/armySheet';
import type { ArmySheet, UnitStats } from '@/types/sheet';

/**
 * Printable army sheet: an overview of the picked cards and their costs, then the stat card
 * of every unit and token in the army. The browser's print dialog makes paper or a PDF of it.
 */
const props = defineProps<{
    sheet: ArmySheet;
    backUrl: string;
}>();

const STAT_LABELS: [keyof UnitStats, string][] = [
    ['speed', 'Speed'],
    ['armour', 'Armour'],
    ['evade', 'Evade'],
    ['shield', 'Shield'],
    ['hit_points', 'Hit points'],
    ['size', 'Size'],
];

/** Unit cards first, then the tokens the army can put on the table. */
const groups = computed(() => [
    {
        title: 'Unit stat cards',
        items: statCards(props.sheet.units).map((card) => ({
            card,
            sources: [] as string[],
        })),
    },
    {
        title: 'Tokens',
        items: props.sheet.tokens.map((token) => ({
            card: tokenCard(token),
            sources: token.sources,
        })),
    },
]);

const scaleName = computed(
    () =>
        props.sheet.scale.charAt(0).toUpperCase() + props.sheet.scale.slice(1),
);
const updated = computed(() =>
    props.sheet.updated_at
        ? new Intl.DateTimeFormat('en-GB', {
              dateStyle: 'short',
              timeStyle: 'short',
          }).format(new Date(props.sheet.updated_at))
        : null,
);
const upgradeMinerals = computed(() =>
    props.sheet.units.reduce(
        (sum, unit) => sum + unit.mineral_cost - unit.base_cost,
        0,
    ),
);

const stats = (card: StatCard) =>
    STAT_LABELS.filter(([key]) => card.stats[key] !== undefined).map(
        ([key, label]) => ({ label, value: card.stats[key]! }),
    );

function print(): void {
    window.print();
}

function back(): void {
    router.visit(props.backUrl);
}

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
    }

    if (event.key === 'p' || event.key === 'P') {
        event.preventDefault();
        print();
    } else if (event.key === 'Escape') {
        back();
    }
});
</script>

<template>
    <Head :title="`${sheet.name} (print)`" />

    <div class="sc sheet-page dark" :data-race="sheet.faction.race">
        <header class="topbar sheet-bar">
            <button type="button" class="menu-btn" @click="back">
                BACK<kbd>Esc</kbd>
            </button>
            <div class="sheet-bar-title">{{ sheet.name }}</div>
            <div class="spacer" />
            <span class="sheet-bar-hint">
                Pick "Save as PDF" as the printer to keep a PDF.
            </span>
            <button type="button" class="menu-btn sheet-print" @click="print">
                PRINT / SAVE AS PDF<kbd>P</kbd>
            </button>
        </header>

        <article class="sheet">
            <header class="sheet-head">
                <div>
                    <div class="sheet-kicker">
                        {{ sheet.faction.name }} · {{ scaleName }}
                        <template v-if="sheet.author">
                            · by {{ sheet.author }}</template
                        >
                        <template v-if="updated"> · {{ updated }}</template>
                    </div>
                    <h1 class="sheet-title">{{ sheet.name }}</h1>
                    <div class="sheet-totals">
                        <span>
                            <b>{{ sheet.minerals.used }}</b> /
                            {{ sheet.minerals.limit }} minerals
                        </span>
                        <span>
                            <b>{{ sheet.gas.used }}</b> /
                            {{ sheet.gas.limit }} gas
                        </span>
                        <span>{{ sheet.units.length }} units</span>
                        <span
                            class="sheet-valid"
                            :class="{ bad: !sheet.is_valid }"
                            >{{
                                sheet.is_valid ? 'Valid army' : 'Needs changes'
                            }}</span
                        >
                    </div>
                </div>
                <figure v-if="sheet.qr_url" class="sheet-qr">
                    <img
                        :src="sheet.qr_url"
                        alt="QR code linking to this army"
                        width="84"
                        height="84"
                    />
                    <figcaption>Scan for the list</figcaption>
                </figure>
            </header>

            <section class="sheet-overview">
                <div>
                    <h2 class="sheet-h">Tactical cards</h2>
                    <table class="sheet-table">
                        <thead>
                            <tr>
                                <th>Card</th>
                                <th class="num">Gas</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="(card, i) in sheet.tactical_cards"
                                :key="i"
                            >
                                <td>
                                    {{ card.name }}
                                    <small v-if="card.category !== 'tactical'">
                                        {{ card.category }}
                                    </small>
                                </td>
                                <td class="num">{{ card.gas_cost }}</td>
                            </tr>
                            <tr v-if="!sheet.tactical_cards.length">
                                <td colspan="2" class="muted">None</td>
                            </tr>
                        </tbody>
                        <tfoot>
                            <tr>
                                <td>Total</td>
                                <td class="num">
                                    {{ sheet.gas.used }} / {{ sheet.gas.limit }}
                                </td>
                            </tr>
                        </tfoot>
                    </table>

                    <h2 class="sheet-h">Missions and deployments</h2>
                    <ul class="sheet-list">
                        <li
                            v-for="mission in sheet.missions"
                            :key="mission.name"
                        >
                            <small>Mission</small> {{ mission.name }}
                        </li>
                        <li
                            v-for="deployment in sheet.deployments"
                            :key="deployment.name"
                        >
                            <small>Deployment</small> {{ deployment.name }}
                        </li>
                        <li
                            v-if="
                                !sheet.missions.length &&
                                !sheet.deployments.length
                            "
                            class="muted"
                        >
                            None picked
                        </li>
                    </ul>
                </div>

                <div>
                    <h2 class="sheet-h">Units</h2>
                    <table class="sheet-table">
                        <thead>
                            <tr>
                                <th>Unit</th>
                                <th class="num">Models</th>
                                <th class="num">Supply</th>
                                <th>Upgrades</th>
                                <th class="num">Minerals</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(unit, i) in sheet.units" :key="i">
                                <td>
                                    {{ unit.name }}
                                    <small class="slot">{{
                                        unit.army_slot
                                    }}</small>
                                </td>
                                <td class="num">{{ unit.models }}</td>
                                <td class="num">{{ unit.supply }}</td>
                                <td class="upgrades">
                                    <span
                                        v-for="upgrade in unit.upgrades"
                                        :key="upgrade.name"
                                        >{{ upgrade.name }}
                                        <small>{{ upgrade.cost }}</small></span
                                    >
                                    <span
                                        v-if="!unit.upgrades.length"
                                        class="muted"
                                        >-</span
                                    >
                                </td>
                                <td class="num">
                                    {{ unit.mineral_cost }}
                                    <small v-if="unit.upgrades.length"
                                        >{{ unit.base_cost }} +
                                        {{
                                            unit.mineral_cost - unit.base_cost
                                        }}</small
                                    >
                                </td>
                            </tr>
                            <tr v-if="!sheet.units.length">
                                <td colspan="5" class="muted">No units</td>
                            </tr>
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colspan="4">
                                    Total
                                    <small v-if="upgradeMinerals"
                                        >incl. {{ upgradeMinerals }} on
                                        upgrades</small
                                    >
                                </td>
                                <td class="num">
                                    {{ sheet.minerals.used }} /
                                    {{ sheet.minerals.limit }}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </section>

            <section
                v-for="group in groups"
                :key="group.title"
                class="sheet-cards"
            >
                <template v-if="group.items.length">
                    <h2 class="sheet-h sheet-h-cards">{{ group.title }}</h2>

                    <div
                        v-for="{ card, sources } in group.items"
                        :key="card.key"
                        class="stat-card"
                    >
                        <header class="stat-head">
                            <div class="stat-name">
                                <h3>
                                    {{ card.name }}
                                    <span v-if="card.copies > 1" class="copies"
                                        >×{{ card.copies }}</span
                                    >
                                </h3>
                                <div class="stat-meta">
                                    <span v-if="!sources.length"
                                        >{{ card.models }} models ·
                                        {{ card.supply }} supply</span
                                    >
                                    <span v-else
                                        >From {{ sources.join(', ') }}</span
                                    >
                                    <span v-if="card.role">{{
                                        card.role
                                    }}</span>
                                    <span v-if="card.base"
                                        >{{ card.base }} base</span
                                    >
                                    <span v-if="card.combat_tags.length">{{
                                        card.combat_tags.join(', ')
                                    }}</span>
                                </div>
                                <div
                                    v-if="card.upgrades.length"
                                    class="stat-upgrades"
                                >
                                    Upgrades: {{ card.upgrades.join(', ') }}
                                </div>
                            </div>
                            <dl class="stat-boxes">
                                <div
                                    v-for="stat in stats(card)"
                                    :key="stat.label"
                                >
                                    <dd>{{ stat.value }}</dd>
                                    <dt>{{ stat.label }}</dt>
                                </div>
                            </dl>
                        </header>

                        <div
                            v-for="phase in card.phases"
                            :key="phase.phase"
                            class="stat-phase"
                        >
                            <h4>{{ phase.phase }} phase</h4>

                            <table
                                v-if="phase.weapons.length"
                                class="weapon-table"
                            >
                                <thead>
                                    <tr>
                                        <th>Weapon</th>
                                        <th>Rng</th>
                                        <th>Target</th>
                                        <th>RoA</th>
                                        <th>Hit</th>
                                        <th>Surge</th>
                                        <th>S dice</th>
                                        <th>Dmg</th>
                                        <th>Keywords</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr
                                        v-for="(weapon, i) in phase.weapons"
                                        :key="i"
                                        :class="{ upgraded: weapon.upgrade }"
                                    >
                                        <td class="weapon-name">
                                            {{ weapon.name }}
                                            <small v-if="weapon.mode">{{
                                                weapon.mode
                                            }}</small>
                                            <small v-if="weapon.replaces"
                                                >Specialist, for
                                                {{ weapon.replaces }}</small
                                            >
                                        </td>
                                        <td>{{ weapon.range }}</td>
                                        <td>{{ weapon.target }}</td>
                                        <td>{{ weapon.roa }}</td>
                                        <td>{{ weapon.hit }}</td>
                                        <td>{{ weapon.surge }}</td>
                                        <td>{{ weapon.surge_dice }}</td>
                                        <td>{{ weapon.damage }}</td>
                                        <td class="keywords">
                                            {{ weapon.keywords ?? '-' }}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>

                            <p
                                v-for="(ability, i) in phase.abilities"
                                :key="i"
                                class="ability"
                                :class="{ upgraded: ability.upgrade }"
                            >
                                <b>{{ ability.name }}</b>
                                <span
                                    v-if="ability.type"
                                    class="ability-type"
                                    :class="ability.type.toLowerCase()"
                                    >{{ ability.type }}</span
                                >
                                <span
                                    v-if="ability.cost"
                                    class="ability-cost"
                                    >{{ ability.cost }}</span
                                >
                                {{ ability.text }}
                            </p>
                        </div>
                    </div>
                </template>
            </section>

            <footer class="sheet-foot">
                Stats from the Archon print-and-play card sheets. Highlighted
                rows come from upgrades.
                <template v-if="sheet.share_url">
                    · {{ sheet.share_url }}</template
                >
            </footer>
        </article>
    </div>
</template>
