<script setup lang="ts">
import { computed } from 'vue';
import { usePlayMode } from '@/composables/usePlay';
import {
    cardAbilityStatus,
    exhaustsCard,
    selfDamage,
    unitAbilityStatus,
} from '@/lib/play/game';
import { costAmount } from '@/lib/play/roster';
import type { PlayCard, PlayUnit } from '@/lib/play/roster';
import type { CardAbility } from '@/types/army';

/** One ability with its rules text and, unless it is passive, the button to use it. */
const props = defineProps<{
    ability: CardAbility;
    unit?: PlayUnit;
    card?: PlayCard;
}>();

const play = usePlayMode();
const { game, table } = play;

const resource = computed(() => table.value.roster.resourceName);
const cost = computed(() => costAmount(props.ability.cost));

const button = computed(() => {
    const { ability, unit, card } = props;

    if (ability.type === 'Passive' || (!unit && !card)) {
        return null;
    }

    const status = unit
        ? unitAbilityStatus(game.value!, table.value, unit, ability)
        : cardAbilityStatus(game.value!, card!, ability);

    if (status.can) {
        const hurts = selfDamage(ability);

        return {
            look: 'go',
            can: true,
            label: card
                ? exhaustsCard(ability)
                    ? 'Use and exhaust card'
                    : 'Use, card stays ready'
                : [
                      cost.value === 0
                          ? 'Use, no cost'
                          : `Use for ${cost.value} ${resource.value}`,
                      hurts ? `takes ${hurts} damage` : '',
                  ]
                      .filter(Boolean)
                      .join(', '),
        };
    }

    const used = status.reason === 'used' || status.reason === 'used-once';

    return {
        look: used ? 'done' : 'off',
        can: false,
        label: {
            used: 'Used this round',
            'used-once': 'Used, once per game',
            phase:
                ability.phase && ability.phase !== 'Any'
                    ? `${ability.phase} phase only`
                    : 'Not during scoring',
            reserve: unit?.token ? 'Not in play' : 'In reserve',
            destroyed: 'Destroyed',
            exhausted: 'Card is exhausted',
            resource: `Not enough ${resource.value} cards ready`,
        }[status.reason],
    };
});

function use(): void {
    if (props.card) {
        play.useCard(props.card, props.ability);
    } else if (cost.value === 0) {
        play.useAbility(props.unit!, props.ability, []);
    } else {
        play.payFor(props.unit!, props.ability);
    }
}
</script>

<template>
    <section class="pm-frame pm-ability">
        <h3>
            {{ ability.name }}
            <span
                v-if="ability.type"
                class="pm-tag"
                :class="ability.type.toLowerCase()"
                >{{ ability.type }}</span
            >
        </h3>
        <p>{{ ability.text }}</p>
        <button
            v-if="button"
            type="button"
            class="pm-btn"
            :class="button.look"
            :disabled="!button.can"
            @click="use"
        >
            {{ button.label }}
        </button>
    </section>
</template>
