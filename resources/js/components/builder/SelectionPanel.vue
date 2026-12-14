<script setup lang="ts">
import { computed } from 'vue';
import AbilityList from '@/components/builder/AbilityList.vue';
import CardArt from '@/components/builder/CardArt.vue';
import GameIcon from '@/components/builder/GameIcon.vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { useKeyboardLayout } from '@/composables/useKeyboardLayout';
import { cardThumb, unitPortrait } from '@/lib/cardArt';
import { ARMY_SLOTS } from '@/types/army';
import type { CardAbility } from '@/types/army';

const builder = useBuilder();
const { draft, state, rules, catalog, limits, errors } = builder;
const { label } = useKeyboardLayout();

const selectedUnit = computed(() =>
    state.selection?.kind === 'unit'
        ? draft.value.units[state.selection.index]
        : undefined,
);
const unit = computed(() =>
    selectedUnit.value ? rules.unit(selectedUnit.value.unit) : undefined,
);
const position = computed(() =>
    unit.value && selectedUnit.value
        ? unit.value.compositions.findIndex(
              (c) => c.id === selectedUnit.value!.composition,
          )
        : 0,
);

/** The unit's own abilities, then those its chosen upgrades add. */
const unitAbilities = computed(() =>
    unit.value && selectedUnit.value
        ? [
              ...unit.value.abilities,
              ...unit.value.upgrades
                  .filter((upgrade) =>
                      selectedUnit.value!.upgrades.includes(upgrade.id),
                  )
                  .flatMap((upgrade) =>
                      upgrade.abilities.map((ability) => ({
                          ...ability,
                          source: upgrade.name,
                      })),
                  ),
          ]
        : [],
);

const upgradeTitle = (abilities: CardAbility[]): string | undefined =>
    abilities.length
        ? abilities
              .map((ability) => `${ability.name}: ${ability.text}`)
              .join('\n\n')
        : undefined;

const selectedCard = computed(() => {
    if (state.selection?.kind !== 'card') {
        return undefined;
    }

    const slug = draft.value.tactical_cards[state.selection.index];

    return {
        card: rules.card(slug),
        copies: draft.value.tactical_cards.filter((s) => s === slug).length,
    };
});

const mission = computed(() =>
    state.selection?.kind === 'mission'
        ? rules.missions.get(state.selection.slug)
        : undefined,
);
const deployment = computed(() =>
    state.selection?.kind === 'deployment'
        ? rules.deployments.get(state.selection.slug)
        : undefined,
);

const help = computed(() => {
    switch (state.step) {
        case 'faction':
            return {
                title: 'STEP 1 · FACTION',
                text: 'Choose a race and exactly one Faction Card. Its tags decide which units and tactical cards are allowed: every tag on a card must also be on the faction card. Then pick the engagement scale.',
            };
        case 'buildings':
            return {
                title: 'STEP 2 · BUILDINGS',
                text: `Buy tactical cards with vespene gas (${limits.value.gas} at ${catalog.scales[draft.value.scale].name}). Each card opens extra army slots on top of the faction card. Leftover gas is lost.`,
            };
        case 'recruit':
            return {
                title: 'STEP 3 · RECRUIT',
                text: `Recruit units with minerals (${limits.value.minerals}). A unit fills slots of its type equal to its supply value, which depends on the composition you pick. Upgrades also cost minerals.`,
            };
        default:
            return {
                title: 'STEP 4 · SCENARIO',
                text: 'Bring 2 Mission and 2 Deployment cards, no duplicates. At the table the player without draft control removes 2 of the 4 cards; the other picks 1 of the last 2.',
            };
    }
});

const problems = computed(() =>
    state.serverErrors.length ? state.serverErrors : errors.value,
);
</script>

<template>
    <div
        v-if="selectedUnit && unit"
        class="selp"
        :class="{ 'with-abil': unitAbilities.length }"
    >
        <button
            type="button"
            class="art art-btn"
            :aria-label="`View the ${unit.name} card`"
            @click="builder.viewCards()"
        >
            <CardArt
                :src="unitPortrait(unit.slug)"
                :icon="unit.army_slot"
                :abbreviation="unit.abbreviation"
                portrait
            />
            <span class="art-cta">Card<span class="k">I</span></span>
        </button>
        <div class="selp-info">
            <div class="selp-title">
                <h3>{{ unit.name }}</h3>
                <button
                    type="button"
                    class="card-link"
                    @click="builder.viewCards()"
                >
                    View card<span class="k">I</span>
                </button>
                <button
                    v-if="!unit.is_unique"
                    type="button"
                    class="card-link"
                    @click="builder.duplicateSelected()"
                >
                    Duplicate<span class="k">{{ label(12) }}</span>
                </button>
            </div>
            <div class="line">
                <span
                    class="slotbadge"
                    :style="{ background: `var(--${unit.army_slot})` }"
                >
                    {{ unit.army_slot.toUpperCase() }}
                </span>
                <span>Tags <b>{{ unit.tags.join(', ') }}</b></span>
                <span
                    >Cost
                    <b style="color: var(--mineral)">{{
                        rules.unitCost(selectedUnit)
                    }}</b></span
                >
                <span>Slots <b>{{ rules.supply(selectedUnit) }}</b></span>
            </div>
            <div class="comp">
                <button
                    v-for="(composition, i) in unit.compositions"
                    :key="composition.id"
                    type="button"
                    :class="{ on: selectedUnit.composition === composition.id }"
                    @click="builder.setComposition(composition.id)"
                >
                    {{ composition.models }} models ·
                    {{ composition.mineral_cost
                    }}<span class="k">{{ label(i) }}</span>
                </button>
            </div>
            <div class="upgl">
                <label
                    v-for="upgrade in unit.upgrades"
                    :key="upgrade.id"
                    :title="upgradeTitle(upgrade.abilities)"
                >
                    <input
                        type="checkbox"
                        :checked="selectedUnit.upgrades.includes(upgrade.id)"
                        @change="builder.toggleUpgrade(upgrade.id)"
                    />
                    <span
                        class="upg-name"
                        :class="{ 'has-abil': upgrade.abilities.length }"
                        >{{ upgrade.name }}</span
                    >
                    <span v-if="upgrade.is_specialist" class="sp">SPEC</span>
                    <span class="c">{{
                        upgrade.costs[position] ?? upgrade.costs[0]
                    }}</span>
                </label>
                <span
                    v-if="!unit.upgrades.length"
                    style="color: var(--sc-muted)"
                >
                    No upgrades listed for this unit.
                </span>
            </div>
        </div>
        <div v-if="unitAbilities.length" class="selp-abil">
            <div class="sec-h">Special abilities</div>
            <AbilityList :abilities="unitAbilities" />
        </div>
    </div>

    <div
        v-else-if="selectedCard"
        class="selp"
        :class="{ 'with-abil': selectedCard.card.abilities.length }"
    >
        <button
            type="button"
            class="art art-btn"
            :aria-label="`View the ${selectedCard.card.name} card`"
            @click="builder.viewCards()"
        >
            <CardArt
                :src="cardThumb(selectedCard.card.slug)"
                icon="building"
                :abbreviation="selectedCard.card.abbreviation"
            />
            <span class="art-cta">Card<span class="k">I</span></span>
        </button>
        <div class="selp-info">
            <div class="selp-title">
                <h3>{{ selectedCard.card.name }}</h3>
                <button
                    type="button"
                    class="card-link"
                    @click="builder.viewCards()"
                >
                    View card<span class="k">I</span>
                </button>
                <button
                    type="button"
                    class="sel-remove"
                    @click="builder.removeSelected()"
                >
                    Remove<span class="k">Del</span>
                </button>
            </div>
            <div class="line">
                <span style="text-transform: capitalize"
                    >{{ selectedCard.card.category }} card</span
                >
                <span
                    >Gas
                    <b style="color: var(--gas)">{{
                        selectedCard.card.gas_cost
                    }}</b></span
                >
                <span>In army <b>×{{ selectedCard.copies }}</b></span>
                <span>Tags <b>{{ selectedCard.card.tags.join(', ') }}</b></span>
            </div>
            <div class="gain" style="margin: 6px 0 10px">
                <template v-for="slot in ARMY_SLOTS" :key="slot">
                    <span
                        v-if="selectedCard.card.slots[slot]"
                        :style="{ color: `var(--${slot})` }"
                    >
                        +{{ selectedCard.card.slots[slot] }}
                        {{ slot.toUpperCase() }}
                    </span>
                </template>
            </div>
            <p style="margin: 0; color: var(--sc-muted); font-size: 14px">
                <template v-if="selectedCard.card.is_unique"
                    >Unique: one copy per army.</template
                >
                <template v-else>
                    <span class="kb-only"
                        >Press the card's hotkey again to add another
                        copy.</span
                    >
                    <span class="touch-only"
                        >Tap its command again to add another copy.</span
                    >
                </template>
            </p>
        </div>
        <div v-if="selectedCard.card.abilities.length" class="selp-abil">
            <div class="sec-h">Special abilities</div>
            <AbilityList :abilities="selectedCard.card.abilities" />
        </div>
    </div>

    <div v-else-if="mission" class="selp">
        <div class="art">
            <GameIcon name="mission" />
            <b>{{ mission.abbreviation }}</b>
        </div>
        <div>
            <h3>{{ mission.name }}</h3>
            <div v-if="mission.sides[draft.scale]" class="line">
                <span
                    >Mission card ·
                    {{ catalog.scales[draft.scale].name }} side</span
                >
                <span>
                    Supply
                    <b>{{ mission.sides[draft.scale]!.starting_supply }}</b> +<b
                        >{{ mission.sides[draft.scale]!.supply_per_round }}</b
                    >/round
                </span>
                <span
                    >Rounds
                    <b>{{ mission.sides[draft.scale]!.game_length }}</b></span
                >
            </div>
            <p style="margin: 4px 0 0; color: var(--sc-muted); font-size: 14px">
                {{ mission.note }}
            </p>
            <button
                type="button"
                class="sel-remove"
                @click="builder.removeSelected()"
            >
                Remove<span class="k">Del</span>
            </button>
        </div>
    </div>

    <div v-else-if="deployment" class="selp">
        <div class="art">
            <GameIcon name="map" />
            <b>{{ deployment.abbreviation }}</b>
        </div>
        <div>
            <h3>{{ deployment.name }}</h3>
            <div class="line">
                <span
                    >Deployment card ·
                    {{ catalog.scales[deployment.scale].name }} side</span
                >
                <span>Markers <b>{{ deployment.markers }}</b></span>
            </div>
            <p style="margin: 4px 0 0; color: var(--sc-muted); font-size: 14px">
                Entry edges, Zones of Influence and marker positions are printed
                on the card.
            </p>
            <button
                type="button"
                class="sel-remove"
                @click="builder.removeSelected()"
            >
                Remove<span class="k">Del</span>
            </button>
        </div>
    </div>

    <div v-else class="summary">
        <div>
            <h3>{{ help.title }}</h3>
            <p>{{ help.text }}</p>
            <ul v-if="state.step === 'scenario'" class="errors">
                <li v-for="problem in problems.slice(0, 3)" :key="problem">
                    {{ problem }}
                </li>
                <li v-if="!problems.length" style="color: var(--gas)">
                    Army list is valid.
                    <span class="kb-only">Press {{ label(14) }} to save.</span>
                    <span class="touch-only">Tap SAVE to save it.</span>
                </li>
            </ul>
        </div>
        <div class="keys kb-only">
            <span
                ><span class="k">{{ label(0) }}</span>…<span class="k">{{
                    label(14)
                }}</span></span
            ><span>Command card</span>
            <span><span class="k">F1</span>…<span class="k">F4</span></span
            ><span>Switch step</span>
            <span><span class="k">Tab</span></span
            ><span>Cycle selected card</span>
            <span><span class="k">Del</span></span
            ><span>Remove selected card</span>
            <span><span class="k">I</span></span
            ><span>View printed card</span>
            <span><span class="k">Esc</span></span
            ><span>Deselect / back</span>
        </div>
    </div>
</template>
