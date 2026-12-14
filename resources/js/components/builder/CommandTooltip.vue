<script setup lang="ts">
import { computed } from 'vue';
import AbilityList from '@/components/builder/AbilityList.vue';
import GameIcon from '@/components/builder/GameIcon.vue';
import ResourceIcon from '@/components/builder/ResourceIcon.vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import type { Command } from '@/composables/useArmyBuilder';
import { ARMY_SLOTS } from '@/types/army';
import type {
    ArmySlot,
    Race,
    SlotCounts,
    Unit,
    UnitUpgrade,
} from '@/types/army';

const props = defineProps<{
    command: Command;
    hotkey: string;
}>();

const { catalog, draft, commandCards } = useBuilder();

const detail = computed(() => props.command.detail);

const RACE_BLURBS = {
    terran: 'Exiled humans. Versatile, armoured, adaptable.',
    zerg: 'The Swarm. Cheap bodies, relentless numbers.',
    protoss: 'Ancient psionic warriors. Few, but elite.',
} as const;

const RESOURCES = {
    terran: 'Command Points (CP)',
    zerg: 'Biomass (BM)',
    protoss: 'Psionic Energy (PE)',
} as const;

const gains = (slots: SlotCounts): ArmySlot[] =>
    ARMY_SLOTS.filter((slot) => slots[slot] > 0);
const cm = (inches: number): number => Math.round(inches * 2.54);

const factionNames = (race: Race): string =>
    catalog.factions
        .filter((f) => f.race === race)
        .map((f) => f.name)
        .join(' · ');

const costsBySize = (unit: Unit, upgrade: UnitUpgrade): string =>
    unit.compositions
        .map(
            (c, i) =>
                `${c.models} models ${upgrade.costs[i] ?? upgrade.costs[0]}`,
        )
        .join(' · ');
const capitalise = (value: string): string =>
    value.charAt(0).toUpperCase() + value.slice(1);

const copies = computed(() => {
    const d = detail.value;

    if (d?.kind === 'tactical') {
        return draft.value.tactical_cards.filter((slug) => slug === d.card.slug)
            .length;
    }

    if (d?.kind === 'unit') {
        return draft.value.units.filter((entry) => entry.unit === d.unit.slug)
            .length;
    }

    return 0;
});

/** Abilities printed on the card behind the command; an upgrade shows what it adds. */
const abilities = computed(() => {
    const d = detail.value;

    switch (d?.kind) {
        case 'faction':
            return d.faction.abilities;
        case 'tactical':
            return d.card.abilities;
        case 'unit':
            return d.unit.abilities;
        case 'upgrade':
            return d.upgrade.abilities;
        default:
            return [];
    }
});

const hasCard = computed(() => commandCards(detail.value).length > 0);

const subtitle = computed(() => {
    const d = detail.value;

    switch (d?.kind) {
        case 'race':
            return 'Race';
        case 'faction':
            return 'Faction card · Unique';
        case 'scale':
            return 'Engagement scale';
        case 'tactical':
            return [
                `${capitalise(d.card.category)} card`,
                d.card.is_unique ? 'Unique' : null,
            ]
                .filter(Boolean)
                .join(' · ');
        case 'unit':
            return [
                `${capitalise(d.unit.army_slot)} unit`,
                d.unit.is_unique ? 'Unique' : null,
            ]
                .filter(Boolean)
                .join(' · ');
        case 'composition':
            return `Composition option · ${d.unit.name}`;
        case 'upgrade':
            return `Upgrade · ${d.unit.name}`;
        case 'mission':
            return `Mission card · ${catalog.scales[draft.value.scale].name} side`;
        case 'deployment':
            return `Deployment card · ${catalog.scales[d.deployment.scale].name} side`;
        default:
            return null;
    }
});
</script>

<template>
    <div class="tip show" role="tooltip">
        <div class="tip-head">
            <GameIcon
                v-if="command.icon"
                :name="command.icon"
                class="tip-icon"
            />
            <div class="tip-title">
                <span>{{ command.title }}</span>
                <small v-if="subtitle">{{ subtitle }}</small>
            </div>
            <span class="k">{{ hotkey }}</span>
        </div>

        <div v-if="command.cost" class="cost">
            <span
                v-if="command.cost.minerals !== undefined"
                style="color: var(--mineral)"
            >
                <ResourceIcon type="minerals" width="12" height="12" />
                {{ command.cost.minerals }}
            </span>
            <span
                v-if="command.cost.gas !== undefined"
                style="color: var(--gas)"
            >
                <ResourceIcon type="gas" width="12" height="12" />
                {{ command.cost.gas }}
            </span>
        </div>

        <!-- Race -->
        <template v-if="detail?.kind === 'race'">
            <p>{{ RACE_BLURBS[detail.race] }}</p>
            <div class="tip-label">Faction cards</div>
            <p class="tip-list">
                {{ factionNames(detail.race) }}
            </p>
        </template>

        <!-- Faction card -->
        <template v-else-if="detail?.kind === 'faction'">
            <div class="tags">
                <span
                    v-for="tag in detail.faction.tags"
                    :key="tag"
                    class="tag"
                    >{{ tag }}</span
                >
            </div>
            <div class="tip-label">Starting army slots</div>
            <div class="tip-slots">
                <span
                    v-for="slot in ARMY_SLOTS"
                    :key="slot"
                    :style="{ color: `var(--${slot})` }"
                >
                    <b>{{ detail.faction.slots[slot] }}</b>{{ slot }}
                </span>
            </div>
            <p v-if="detail.faction.required_card" class="tip-warn">
                Must include exactly {{ detail.faction.required_card.count }}
                {{ capitalise(detail.faction.required_card.category) }} card.
            </p>
            <p>
                Generates {{ RESOURCES[detail.faction.race] }}. Units and
                tactical cards need every tag on this card.
            </p>
        </template>

        <!-- Engagement scale -->
        <template v-else-if="detail?.kind === 'scale'">
            <dl class="tip-stats">
                <dt>Minerals</dt>
                <dd style="color: var(--mineral)">
                    {{ catalog.scales[detail.scale].minerals }}
                </dd>
                <dt>Vespene gas</dt>
                <dd style="color: var(--gas)">
                    {{ catalog.scales[detail.scale].gas }}
                </dd>
                <dt>Battlefield</dt>
                <dd>
                    {{ catalog.scales[detail.scale].battlefield[1] }}″ ×
                    {{ catalog.scales[detail.scale].battlefield[0] }}″ ({{
                        cm(catalog.scales[detail.scale].battlefield[1])
                    }}
                    × {{ cm(catalog.scales[detail.scale].battlefield[0]) }} cm)
                </dd>
            </dl>
        </template>

        <!-- Tactical, creep or virus card -->
        <template v-else-if="detail?.kind === 'tactical'">
            <div class="tags">
                <span v-for="tag in detail.card.tags" :key="tag" class="tag">{{
                    tag
                }}</span>
            </div>
            <div class="tip-label">Adds army slots</div>
            <div v-if="gains(detail.card.slots).length" class="gain">
                <span
                    v-for="slot in gains(detail.card.slots)"
                    :key="slot"
                    :style="{ color: `var(--${slot})` }"
                >
                    +{{ detail.card.slots[slot] }} {{ slot.toUpperCase() }}
                </span>
            </div>
            <p v-else>None: bought for its special ability.</p>
            <p v-if="copies" class="tip-note">In your army ×{{ copies }}</p>
        </template>

        <!-- Unit card -->
        <template v-else-if="detail?.kind === 'unit'">
            <div class="tags">
                <span v-for="tag in detail.unit.tags" :key="tag" class="tag">{{
                    tag
                }}</span>
            </div>
            <table class="tip-table">
                <thead>
                    <tr>
                        <th>Models</th>
                        <th>{{ capitalise(detail.unit.army_slot) }} slots</th>
                        <th>Minerals</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="composition in detail.unit.compositions"
                        :key="composition.id"
                    >
                        <td>{{ composition.models }}</td>
                        <td>{{ composition.supply }}</td>
                        <td style="color: var(--mineral)">
                            {{ composition.mineral_cost }}
                        </td>
                    </tr>
                </tbody>
            </table>
            <template v-if="detail.unit.upgrades.length">
                <div class="tip-label">Upgrades</div>
                <ul class="tip-upgrades">
                    <li
                        v-for="upgrade in detail.unit.upgrades"
                        :key="upgrade.id"
                    >
                        <span>
                            {{ upgrade.name }}
                            <span v-if="upgrade.is_specialist" class="sp"
                                >SPEC</span
                            >
                            <small v-if="upgrade.replaces"
                                >replaces {{ upgrade.replaces }}</small
                            >
                        </span>
                        <b style="color: var(--mineral)">{{
                            [...new Set(upgrade.costs)].join(' / ')
                        }}</b>
                    </li>
                </ul>
            </template>
            <p v-if="copies" class="tip-note">In your army ×{{ copies }}</p>
        </template>

        <!-- Composition option (selected unit) -->
        <template v-else-if="detail?.kind === 'composition'">
            <dl class="tip-stats">
                <dt>Models</dt>
                <dd>{{ detail.composition.models }}</dd>
                <dt>Supply value</dt>
                <dd>{{ detail.composition.supply }}</dd>
                <dt>Fills</dt>
                <dd :style="{ color: `var(--${detail.unit.army_slot})` }">
                    {{ detail.composition.supply }}
                    {{ detail.unit.army_slot }} slot{{
                        detail.composition.supply > 1 ? 's' : ''
                    }}
                </dd>
            </dl>
        </template>

        <!-- Upgrade (selected unit) -->
        <template v-else-if="detail?.kind === 'upgrade'">
            <p v-if="detail.upgrade.is_specialist">
                Specialist: one nominated model carries it; the others keep
                their equipment.
            </p>
            <p v-else>Applies to every model in the unit.</p>
            <p v-if="detail.upgrade.replaces">
                Replaces: {{ detail.upgrade.replaces }}.
            </p>
            <p v-if="new Set(detail.upgrade.costs).size > 1" class="tip-note">
                Cost depends on unit size:
                {{ costsBySize(detail.unit, detail.upgrade) }}
            </p>
        </template>

        <!-- Mission card -->
        <template v-else-if="detail?.kind === 'mission'">
            <dl v-if="detail.mission.sides[draft.scale]" class="tip-stats">
                <dt>Starting supply</dt>
                <dd>
                    {{ detail.mission.sides[draft.scale]!.starting_supply }}
                </dd>
                <dt>Per round</dt>
                <dd>
                    +{{ detail.mission.sides[draft.scale]!.supply_per_round }}
                </dd>
                <dt>Rounds</dt>
                <dd>{{ detail.mission.sides[draft.scale]!.game_length }}</dd>
                <dt>Markers start</dt>
                <dd>
                    {{
                        capitalise(
                            detail.mission.sides[draft.scale]!.markers_start,
                        )
                    }}
                </dd>
                <dt>Instant win</dt>
                <dd>
                    {{
                        detail.mission.sides[draft.scale]!.instant_win_lead
                            ? `Lead by ${detail.mission.sides[draft.scale]!.instant_win_lead}+ VP`
                            : '—'
                    }}
                </dd>
            </dl>
            <p v-if="detail.mission.note">{{ detail.mission.note }}</p>
        </template>

        <!-- Deployment card -->
        <template v-else-if="detail?.kind === 'deployment'">
            <dl class="tip-stats">
                <dt>Battlefield</dt>
                <dd>
                    {{
                        catalog.scales[detail.deployment.scale].battlefield[1]
                    }}″ ×
                    {{
                        catalog.scales[detail.deployment.scale].battlefield[0]
                    }}″
                </dd>
                <dt>Mission markers</dt>
                <dd>{{ detail.deployment.markers }}</dd>
            </dl>
            <p>
                Entry edges, Zones of Influence and marker positions are printed
                on the card.
            </p>
        </template>

        <p v-else-if="command.description">{{ command.description }}</p>

        <template v-if="abilities.length">
            <div class="tip-label">
                {{
                    detail?.kind === 'upgrade'
                        ? 'Adds abilities'
                        : 'Special abilities'
                }}
            </div>
            <AbilityList :abilities="abilities" />
        </template>

        <p v-if="command.error" class="err">{{ command.error }}</p>

        <div v-if="hasCard" class="tip-view kb-only">
            <span class="k">I</span> View card
        </div>
    </div>
</template>
