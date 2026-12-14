<script setup lang="ts">
import { useEventListener } from '@vueuse/core';
import { computed, ref, watchEffect } from 'vue';
import { useBuilder } from '@/composables/useArmyBuilder';

const builder = useBuilder();
const { state } = builder;

/** Every face of every card in one row: the selected card's sides, then its tokens'. */
const faces = computed(() =>
    state.cards.flatMap((card, cardIndex) =>
        card.faces.map((face) => ({ ...face, card, cardIndex })),
    ),
);
const index = ref(0);
const current = computed(() => faces.value[index.value] ?? faces.value[0]);
const main = computed(() => state.cards[0]);

const KIND_LABELS = {
    unit: 'Unit card',
    token: 'Token card',
    tactical: 'Tactical card',
    faction: 'Faction card',
    mission: 'Mission card',
    deployment: 'Deployment card',
} as const;

/** Load the other sides in the background so flipping is instant. */
watchEffect(() => {
    for (const face of faces.value) {
        new Image().src = face.src;
    }
});

function step(by: number): void {
    const count = faces.value.length;
    index.value = (index.value + by + count) % count;
}

/** Arrows or Tab flip through the faces; Esc (handled by the builder) closes. */
useEventListener('keydown', (event: KeyboardEvent) => {
    if (
        event.key === 'ArrowRight' ||
        (event.key === 'Tab' && !event.shiftKey)
    ) {
        event.preventDefault();
        step(1);
    } else if (
        event.key === 'ArrowLeft' ||
        (event.key === 'Tab' && event.shiftKey)
    ) {
        event.preventDefault();
        step(-1);
    } else if (event.key === 'i' || event.key === 'I') {
        event.preventDefault();
        builder.openDialog(null);
    }
});
</script>

<template>
    <div class="dialog-backdrop" @click.self="builder.openDialog(null)">
        <div
            v-if="current && main"
            class="dialog card-viewer"
            :class="{ portrait: current.height > current.width }"
            role="dialog"
            aria-modal="true"
            aria-labelledby="card-viewer-title"
        >
            <h2 id="card-viewer-title" class="dialog-title">
                {{ main.name }}
                <span class="meta">{{ KIND_LABELS[main.kind] }}</span>
            </h2>

            <figure class="cv-stage">
                <img
                    :key="current.src"
                    :src="current.src"
                    :width="current.width"
                    :height="current.height"
                    :alt="`${current.card.name}, ${current.label.toLowerCase()} side`"
                    decoding="async"
                />
            </figure>

            <div class="cv-faces" role="tablist" aria-label="Card sides">
                <button
                    v-for="(face, i) in faces"
                    :key="face.src"
                    type="button"
                    role="tab"
                    :aria-selected="i === index"
                    :class="{
                        on: i === index,
                        token: face.card.kind === 'token',
                    }"
                    @click="index = i"
                >
                    <template v-if="face.cardIndex > 0"
                        >{{ face.card.name }} ·
                    </template>
                    {{ face.label }}
                </button>
            </div>

            <div class="cv-foot">
                <span class="kb-only">
                    <span class="k">←</span><span class="k">→</span> Flip
                    <span class="k">Esc</span> Close
                </span>
                <span class="cv-credit"
                    >Card © Archon and Blizzard Entertainment, shown with
                    Archon's permission.</span
                >
            </div>
        </div>
    </div>
</template>
