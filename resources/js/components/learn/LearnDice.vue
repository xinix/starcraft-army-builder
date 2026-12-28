<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import type { AttackStage } from '@/lib/learn/dice';

/** An attack rolled stage by stage; stages that are still to come show their name only. */
const props = defineProps<{
    weapon: string;
    stages: AttackStage[];
    /** How many stages are rolled. */
    rolled: number;
}>();

const list = ref<HTMLElement>();

/** Keep the newest roll in view: on a phone the stages don't all fit. */
watch(
    () => props.rolled,
    async (rolled) => {
        await nextTick();
        list.value?.children[rolled - 1]?.scrollIntoView({ block: 'nearest' });
    },
);
</script>

<template>
    <section class="lt-dice" aria-live="polite">
        <h2 class="pm-h">{{ weapon }}</h2>
        <ol ref="list">
            <li
                v-for="(stage, i) in stages"
                :key="stage.key"
                :class="{ waiting: i >= rolled, now: i === rolled }"
            >
                <p class="lt-stage">
                    <b>{{ stage.title }}</b>
                    <span>{{ stage.who }} · {{ stage.target }}</span>
                </p>
                <template v-if="i < rolled">
                    <p v-if="stage.dice.length" class="lt-roll">
                        <span
                            v-for="(die, n) in stage.dice"
                            :key="n"
                            class="lt-die"
                            :class="{ success: die.success }"
                            :style="{ animationDelay: `${n * 50}ms` }"
                            >{{ die.value
                            }}<span class="sr-only">{{
                                die.success ? ' succeeds' : ' fails'
                            }}</span></span
                        >
                    </p>
                    <p class="lt-result">{{ stage.result }}</p>
                </template>
            </li>
        </ol>
    </section>
</template>
