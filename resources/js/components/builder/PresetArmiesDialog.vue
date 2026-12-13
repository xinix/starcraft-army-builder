<script setup lang="ts">
import { useEventListener } from '@vueuse/core';
import { computed, ref } from 'vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { presetDraft } from '@/lib/presets';

/**
 * Ready-made armies, such as the rulebook's example armies. Loading one opens it in the
 * builder as a new, unsaved list. Costs and rule checks use today's cost table, so a list
 * printed at older prices can show up as over budget.
 */
const builder = useBuilder();
const { catalog, rules, currentListId } = builder;

const presets = computed(() =>
    catalog.presets.map((preset) => {
        const draft = presetDraft(preset, catalog);
        const faction = rules.faction(draft);
        const limits = rules.limits(draft);
        const minerals = draft.units.reduce(
            (sum, entry) => sum + rules.unitCost(entry),
            0,
        );
        const gas = draft.tactical_cards.reduce(
            (sum, slug) => sum + rules.card(slug).gas_cost,
            0,
        );

        return {
            preset,
            faction,
            limits,
            minerals,
            gas,
            units: draft.units.length,
            problems: rules.errors(draft),
        };
    }),
);

const active = ref(0);

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    const list = presets.value;

    if (!list.length) {
        return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        active.value =
            (active.value +
                (event.key === 'ArrowDown' ? 1 : -1) +
                list.length) %
            list.length;
    } else if (event.key === 'Enter') {
        event.preventDefault();
        builder.loadPreset(list[active.value].preset);
    }
});
</script>

<template>
    <div class="dialog-backdrop" @click.self="builder.openDialog(null)">
        <div
            class="dialog armies-dialog presets-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="preset-armies-title"
        >
            <h2 id="preset-armies-title" class="dialog-title">
                Preset armies
                <span class="meta"
                    >Example armies from the rulebook<span class="kb-only">
                        · ↑↓ select · Enter load</span
                    ></span
                >
            </h2>

            <p class="dialog-lead">
                Loading one opens it as a new, unsaved army<template
                    v-if="currentListId === null"
                    >, in place of the army you're building now</template
                >. Costs use the current cost table, so some lists printed at
                older prices are now a little over budget.
            </p>

            <ul class="army-rows">
                <li
                    v-for="(item, i) in presets"
                    :key="item.preset.slug"
                    class="army-row"
                    :class="{ active: i === active }"
                    :data-race="item.faction.race"
                    @mouseenter="active = i"
                >
                    <button
                        type="button"
                        class="army-main"
                        @click="builder.loadPreset(item.preset)"
                    >
                        <span class="army-badge">{{
                            item.faction.abbreviation
                        }}</span>
                        <span class="army-name">
                            {{ item.preset.name }}
                            <small>
                                {{ item.faction.name }} ·
                                {{ catalog.scales[item.preset.scale].name }}
                                · {{ item.units }} units ·
                                {{ item.preset.source }}
                            </small>
                        </span>
                        <span
                            class="army-res"
                            :style="{
                                color:
                                    item.minerals > item.limits.minerals
                                        ? 'var(--bad)'
                                        : 'var(--mineral)',
                            }"
                        >
                            {{ item.minerals
                            }}<small>/{{ item.limits.minerals }}</small>
                        </span>
                        <span class="army-res" style="color: var(--gas)">
                            {{ item.gas }}<small>/{{ item.limits.gas }}</small>
                        </span>
                        <span
                            class="army-status"
                            :class="item.problems.length ? 'bad' : 'ok'"
                            :title="item.problems.join('\n')"
                        >
                            {{
                                !item.problems.length
                                    ? 'Valid'
                                    : item.minerals > item.limits.minerals
                                      ? `${item.minerals - item.limits.minerals} over`
                                      : 'Needs changes'
                            }}
                        </span>
                        <span class="army-date">Load</span>
                    </button>
                </li>
            </ul>

            <div class="dialog-actions">
                <button
                    type="button"
                    class="menu-item return"
                    @click="builder.openDialog('menu')"
                >
                    <span class="hk">Esc</span>Back
                </button>
            </div>
        </div>
    </div>
</template>
