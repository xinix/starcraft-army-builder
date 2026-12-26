<script setup lang="ts">
import { router } from '@inertiajs/vue3';
import { useEventListener } from '@vueuse/core';
import { computed, ref, watch } from 'vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { useKeyboardLayout } from '@/composables/useKeyboardLayout';
import { print as printRoute } from '@/routes/armies';

const builder = useBuilder();
const { savedLists, onDevice, currentListId, state, listLimit } = builder;
const { label } = useKeyboardLayout();

const active = ref(0);
const atLimit = computed(
    () => !!listLimit.value && savedLists.value.length >= listLimit.value,
);
const confirming = ref<number | null>(null);

watch(savedLists, (lists) => {
    active.value = Math.min(active.value, Math.max(lists.length - 1, 0));
    confirming.value = null;
});

const dateFormat = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'short',
    timeStyle: 'short',
});

/** Open the printable sheet of a saved list. */
function print(id: number): void {
    router.visit(printRoute(id));
}

function remove(id: number): void {
    if (confirming.value !== id) {
        confirming.value = id;

        return;
    }

    confirming.value = null;
    builder.deleteArmyList(id);
}

useEventListener('keydown', (event: KeyboardEvent) => {
    const lists = savedLists.value;

    if (event.key.toUpperCase() === 'N') {
        event.preventDefault();
        builder.newArmy();

        return;
    }

    if (event.key.toUpperCase() === 'C') {
        event.preventDefault();
        builder.scanArmy();

        return;
    }

    if (event.key.toUpperCase() === 'V' && onDevice.value.length) {
        event.preventDefault();
        builder.openDialog('device');

        return;
    }

    if (!lists.length) {
        return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        active.value =
            (active.value +
                (event.key === 'ArrowDown' ? 1 : -1) +
                lists.length) %
            lists.length;
        confirming.value = null;
    } else if (event.key === 'Enter') {
        event.preventDefault();
        builder.loadArmyList(lists[active.value].id);
    } else if (event.key.toUpperCase() === 'H') {
        event.preventDefault();
        builder.openShare(lists[active.value].id);
    } else if (event.key.toUpperCase() === 'D') {
        event.preventDefault();
        builder.duplicateArmyList(lists[active.value].id);
    } else if (event.key.toUpperCase() === 'P') {
        event.preventDefault();
        print(lists[active.value].id);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        remove(lists[active.value].id);
    }
});
</script>

<template>
    <div class="dialog-backdrop" @click.self="builder.openDialog(null)">
        <div
            class="dialog armies-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="saved-armies-title"
        >
            <h2 id="saved-armies-title" class="dialog-title">
                Saved armies
                <span class="meta"
                    >{{ savedLists.length
                    }}<template v-if="listLimit"> / {{ listLimit }}</template>
                    lists<span class="kb-only">
                        · ↑↓ select · Enter load · H share · D duplicate · P
                        print · Del delete</span
                    ></span
                >
            </h2>

            <p
                v-if="state.loadingLists && !savedLists.length"
                class="dialog-empty"
            >
                Loading…
            </p>
            <p v-else-if="!savedLists.length" class="dialog-empty">
                No saved armies yet. Build one, then press
                <span class="k">{{ label(14) }}</span> in the Scenario step to
                save it.
            </p>

            <ul v-else class="army-rows">
                <li
                    v-for="(list, i) in savedLists"
                    :key="list.id"
                    class="army-row"
                    :class="{
                        active: i === active,
                        open: list.id === currentListId,
                    }"
                    :data-race="list.faction.race"
                    @mouseenter="active = i"
                >
                    <button
                        type="button"
                        class="army-main"
                        @click="builder.loadArmyList(list.id)"
                    >
                        <span class="army-badge">{{
                            list.faction.abbreviation
                        }}</span>
                        <span class="army-name">
                            {{ list.name }}
                            <span v-if="list.share_url" class="shared-tag"
                                >Shared</span
                            >
                            <small>
                                {{ list.faction.name }} ·
                                {{
                                    list.scale === 'standard'
                                        ? 'Standard'
                                        : 'Skirmish'
                                }}
                                · {{ list.unit_count }} units
                                <template v-if="list.id === currentListId">
                                    · open now</template
                                >
                            </small>
                        </span>
                        <span class="army-res" style="color: var(--mineral)">
                            {{ list.minerals.used
                            }}<small>/{{ list.minerals.limit }}</small>
                        </span>
                        <span class="army-res" style="color: var(--gas)">
                            {{ list.gas.used
                            }}<small>/{{ list.gas.limit }}</small>
                        </span>
                        <span
                            class="army-status"
                            :class="list.is_valid ? 'ok' : 'bad'"
                        >
                            {{ list.is_valid ? 'Valid' : 'Needs changes' }}
                        </span>
                        <span class="army-date">
                            {{
                                list.updated_at
                                    ? dateFormat.format(
                                          new Date(list.updated_at),
                                      )
                                    : ''
                            }}
                        </span>
                    </button>
                    <button
                        type="button"
                        class="army-share"
                        :class="{ on: list.share_url }"
                        :aria-label="`Share ${list.name}`"
                        @click="builder.openShare(list.id)"
                    >
                        Share
                    </button>
                    <button
                        type="button"
                        class="army-share"
                        :disabled="atLimit"
                        :title="atLimit ? 'Delete an army first' : undefined"
                        :aria-label="`Duplicate ${list.name}`"
                        @click="builder.duplicateArmyList(list.id)"
                    >
                        Duplicate
                    </button>
                    <button
                        type="button"
                        class="army-share"
                        :aria-label="`Print ${list.name}`"
                        @click="print(list.id)"
                    >
                        Print
                    </button>
                    <button
                        type="button"
                        class="army-delete"
                        :class="{ confirm: confirming === list.id }"
                        :aria-label="`Delete ${list.name}`"
                        @click="remove(list.id)"
                    >
                        {{ confirming === list.id ? 'Confirm' : 'Delete' }}
                    </button>
                </li>
            </ul>

            <div class="dialog-actions">
                <button
                    type="button"
                    class="menu-item"
                    @click="builder.newArmy"
                >
                    <span class="hk">N</span>New army
                </button>
                <button
                    type="button"
                    class="menu-item"
                    @click="builder.scanArmy"
                >
                    <span class="hk">C</span>Scan army code
                </button>
                <button
                    v-if="onDevice.length"
                    type="button"
                    class="menu-item"
                    @click="builder.openDialog('device')"
                >
                    <span class="hk">V</span>On this device ({{
                        onDevice.length
                    }})
                </button>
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
