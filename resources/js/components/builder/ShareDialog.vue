<script setup lang="ts">
import { useEventListener } from '@vueuse/core';
import { computed, ref } from 'vue';
import { useBuilder } from '@/composables/useArmyBuilder';

const builder = useBuilder();
const { savedLists, state, currentListId } = builder;

const list = computed(() =>
    savedLists.value.find((l) => l.id === state.shareListId),
);
const copied = ref(false);

async function copyLink(): Promise<void> {
    if (!list.value?.share_url) {
        return;
    }

    await navigator.clipboard.writeText(list.value.share_url);
    copied.value = true;
    builder.toast('Link copied.', true);
    setTimeout(() => (copied.value = false), 1500);
}

function primary(): void {
    if (!list.value) {
        return;
    }

    if (list.value.share_url) {
        void copyLink();
    } else {
        builder.createShareLink(list.value.id);
    }
}

useEventListener('keydown', (event: KeyboardEvent) => {
    const key = event.key.toUpperCase();

    if (key === 'C') {
        event.preventDefault();
        primary();
    } else if (key === 'O' && list.value?.share_url) {
        event.preventDefault();
        window.open(list.value.share_url, '_blank', 'noopener');
    } else if (key === 'X' && list.value?.share_url) {
        event.preventDefault();
        builder.stopSharing(list.value.id);
    }
});
</script>

<template>
    <div class="dialog-backdrop" @click.self="builder.openDialog(null)">
        <div
            class="dialog share-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-title"
        >
            <h2 id="share-title" class="dialog-title">
                Share army
                <span v-if="list" class="meta">{{ list.name }}</span>
            </h2>

            <p v-if="!list" class="dialog-empty">
                {{
                    state.loadingLists
                        ? 'Loading…'
                        : 'This army list was not found.'
                }}
            </p>

            <template v-else-if="!list.share_url">
                <p class="dialog-lead">
                    This army is private. Create a QR code and link, and your
                    opponent can add it to their own armies, without an account.
                    You can stop sharing at any time.
                </p>
                <div class="menu-items">
                    <button
                        type="button"
                        class="menu-item"
                        @click="builder.createShareLink(list.id)"
                    >
                        <span class="hk">C</span>Create QR code
                    </button>
                </div>
            </template>

            <div v-else class="share-body">
                <img
                    :src="list.qr_url ?? ''"
                    alt="QR code of this army"
                    class="share-qr"
                    width="200"
                    height="200"
                />
                <div class="share-side">
                    <label class="tip-label" for="share-url">Public link</label>
                    <input
                        id="share-url"
                        class="list-name share-url"
                        :value="list.share_url"
                        readonly
                        @focus="($event.target as HTMLInputElement).select()"
                    />
                    <p class="share-note">
                        Let your opponent scan the code with their phone's
                        camera, or with Scan army code in the menu here. They
                        can add the army to their own armies and play it.
                    </p>
                    <p class="share-note">
                        Shares the last saved version<template
                            v-if="list.id === currentListId"
                            >; save first to share your latest changes</template
                        >.
                    </p>
                    <div class="menu-items">
                        <button
                            type="button"
                            class="menu-item"
                            @click="copyLink"
                        >
                            <span class="hk">C</span
                            >{{ copied ? 'Copied' : 'Copy link' }}
                        </button>
                        <a
                            :href="list.share_url"
                            target="_blank"
                            rel="noopener"
                            class="menu-item"
                        >
                            <span class="hk">O</span>Open link
                        </a>
                        <button
                            type="button"
                            class="menu-item danger"
                            @click="builder.stopSharing(list.id)"
                        >
                            <span class="hk">X</span>Stop sharing
                        </button>
                    </div>
                </div>
            </div>

            <button
                type="button"
                class="menu-item return"
                @click="
                    builder.openDialog(
                        state.shareReturn === 'armies' ? 'armies' : null,
                    )
                "
            >
                <span class="hk">Esc</span>Back
            </button>
        </div>
    </div>
</template>
