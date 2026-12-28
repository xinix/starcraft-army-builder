<script setup lang="ts">
import { Link, router, usePage } from '@inertiajs/vue3';
import { useEventListener } from '@vueuse/core';
import { computed } from 'vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { learn, login, logout, register } from '@/routes';
import { print } from '@/routes/armies';
import { edit as profile } from '@/routes/profile';

const builder = useBuilder();
const page = usePage();
const signedIn = computed(() => page.props.auth.user !== null);

type Item = { label: string; hotkey: string; run: () => void };

/** An unsaved army (a preset, or a guest's army) prints straight from the builder. */
const printDraftItem: Item = {
    label: 'Print / save as PDF',
    hotkey: 'P',
    run: builder.printDraft,
};

/** Opens the army as it is in the builder now, saved or not. */
const playItem: Item = {
    label: 'Play this army',
    hotkey: 'Y',
    run: builder.playArmy,
};

/** For the QR code on an opponent's phone. */
const scanItem: Item = {
    label: 'Scan army code',
    hotkey: 'C',
    run: builder.scanArmy,
};

/** The guided first round for new players; T for tutorial, L is Log in. */
const learnItem: Item = {
    label: 'Learn to play',
    hotkey: 'T',
    run: () => router.visit(learn()),
};

const items = computed<Item[]>(() =>
    signedIn.value
        ? [
              playItem,
              {
                  label: 'Saved armies',
                  hotkey: 'A',
                  run: () => builder.openDialog('armies'),
              },
              scanItem,
              {
                  label: 'Preset armies',
                  hotkey: 'E',
                  run: () => builder.openDialog('presets'),
              },
              ...(builder.currentListId
                  ? [
                        {
                            label: 'Share this army',
                            hotkey: 'H',
                            run: () =>
                                builder.openShare(builder.currentListId!),
                        },
                        {
                            label: 'Print / save as PDF',
                            hotkey: 'P',
                            run: () =>
                                router.visit(print(builder.currentListId!)),
                        },
                    ]
                  : [printDraftItem]),
              { label: 'New army', hotkey: 'N', run: builder.newArmy },
              learnItem,
              {
                  label: 'Settings',
                  hotkey: 'S',
                  run: () => router.visit(profile()),
              },
          ]
        : [
              playItem,
              {
                  label: 'My armies',
                  hotkey: 'A',
                  run: () => builder.openDialog('device'),
              },
              scanItem,
              {
                  label: 'Log in',
                  hotkey: 'L',
                  run: () => router.visit(login()),
              },
              {
                  label: 'Register',
                  hotkey: 'R',
                  run: () => router.visit(register()),
              },
              {
                  label: 'Preset armies',
                  hotkey: 'E',
                  run: () => builder.openDialog('presets'),
              },
              printDraftItem,
              { label: 'New army', hotkey: 'N', run: builder.newArmy },
              learnItem,
          ],
);

function logOut(): void {
    router.flushAll();
}

useEventListener('keydown', (event: KeyboardEvent) => {
    const item = items.value.find((i) => i.hotkey === event.key.toUpperCase());

    if (item) {
        event.preventDefault();
        item.run();
    } else if (signedIn.value && event.key.toUpperCase() === 'Q') {
        event.preventDefault();
        router.post(logout.url(), {}, { onBefore: logOut });
    }
});
</script>

<template>
    <div class="dialog-backdrop" @click.self="builder.openDialog(null)">
        <div
            class="dialog menu-dialog crt"
            role="dialog"
            aria-modal="true"
            aria-labelledby="game-menu-title"
        >
            <h2 id="game-menu-title" class="dialog-title">Menu</h2>

            <div class="menu-items">
                <button
                    v-for="item in items"
                    :key="item.label"
                    type="button"
                    class="menu-item"
                    @click="item.run"
                >
                    <span class="hk">{{ item.hotkey }}</span>{{ item.label }}
                </button>

                <Link
                    v-if="signedIn"
                    :href="logout()"
                    as="button"
                    class="menu-item"
                    data-test="logout-button"
                    @click="logOut"
                >
                    <span class="hk">Q</span>Log out
                </Link>
            </div>

            <button
                type="button"
                class="menu-item return"
                @click="builder.openDialog(null)"
            >
                <span class="hk">Esc</span>Return to builder
            </button>
        </div>
    </div>
</template>
