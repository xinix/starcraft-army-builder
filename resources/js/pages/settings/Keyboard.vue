<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { computed } from 'vue';
import Heading from '@/components/Heading.vue';
import {
    LAYOUT_LABELS,
    LAYOUT_NAMES,
    labelsFor,
    useKeyboardLayout,
} from '@/composables/useKeyboardLayout';
import type { KeyboardLayout } from '@/composables/useKeyboardLayout';
import { edit } from '@/routes/keyboard';

defineOptions({
    layout: {
        breadcrumbs: [
            {
                title: 'Keyboard settings',
                href: edit(),
            },
        ],
    },
});

const { layout, detected, detectedLayout } = useKeyboardLayout();

const OPTIONS: KeyboardLayout[] = ['auto', 'qwerty', 'qwertz', 'azerty'];

const autoNote = computed(() => {
    if (!detected.value) {
        return "Your browser can't report the layout, so this shows QWERTY.";
    }

    return detectedLayout.value
        ? `Detected: ${LAYOUT_NAMES[detectedLayout.value]}.`
        : 'Detected a layout of its own; the badges show its letters.';
});

/** The command grid as three rows of five letters. */
const rows = (option: KeyboardLayout) => {
    const labels =
        option === 'auto'
            ? labelsFor('auto', detected.value)
            : LAYOUT_LABELS[option];

    return [labels.slice(0, 5), labels.slice(5, 10), labels.slice(10, 15)];
};
</script>

<template>
    <Head title="Keyboard settings" />

    <h1 class="sr-only">Keyboard settings</h1>

    <div class="flex flex-col space-y-6">
        <Heading
            variant="small"
            title="Keyboard layout"
            description="The command card uses the 3 × 5 block of letter keys on the left of your keyboard, by position. Pick your layout so the hotkey badges show the letters printed on your keys."
        />

        <div class="kb-options" role="radiogroup" aria-label="Keyboard layout">
            <button
                v-for="option in OPTIONS"
                :key="option"
                type="button"
                role="radio"
                class="kb-option"
                :class="{ on: layout === option }"
                :aria-checked="layout === option"
                @click="layout = option"
            >
                <span class="kb-name">{{ LAYOUT_NAMES[option] }}</span>
                <span class="kb-grid" aria-hidden="true">
                    <span
                        v-for="(row, r) in rows(option)"
                        :key="r"
                        class="kb-row"
                    >
                        <span v-for="key in row" :key="key" class="kb-key">{{
                            key
                        }}</span>
                    </span>
                </span>
                <span v-if="option === 'auto'" class="kb-note">{{
                    autoNote
                }}</span>
            </button>
        </div>

        <p class="kb-saved">
            Saved in this browser, so each computer keeps its own keyboard.
        </p>
    </div>
</template>
