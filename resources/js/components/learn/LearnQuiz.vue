<script setup lang="ts">
import { nextTick, ref } from 'vue';
import type { Quiz } from '@/lib/learn/steps';

/** A small question about the step. Any answer explains itself; you can always go on without one. */
defineProps<{ quiz: Quiz; title: string }>();

const picked = ref<number>();
const why = ref<HTMLElement>();

async function pick(i: number): Promise<void> {
    picked.value = i;
    await nextTick();
    why.value?.scrollIntoView({ block: 'nearest' });
}
</script>

<template>
    <section class="pm-frame lt-quiz">
        <h2 class="pm-h">{{ title }}</h2>
        <p>{{ quiz.question }}</p>
        <div class="lt-answers">
            <button
                v-for="(option, i) in quiz.options"
                :key="i"
                type="button"
                class="pm-btn"
                :class="{
                    done: picked === i && option.correct,
                    wrong: picked === i && !option.correct,
                }"
                :aria-pressed="picked === i"
                @click="pick(i)"
            >
                {{ option.text }}
            </button>
        </div>
        <p v-if="picked !== undefined" ref="why" class="lt-why" role="status">
            {{ quiz.options[picked].why }}
        </p>
    </section>
</template>
