<script setup lang="ts">
import { usePage } from '@inertiajs/vue3';
import { useEventListener } from '@vueuse/core';
import { computed, ref, watch } from 'vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { removeDeviceArmy } from '@/lib/deviceArmies';

/** Shared armies added to this browser without an account, such as by scanning a QR code. */
const builder = useBuilder();
const { catalog, rules, onDevice, currentListId } = builder;
const page = usePage();
const signedIn = computed(() => page.props.auth.user !== null);

const rows = computed(() =>
    onDevice.value.map((entry) => ({
        entry,
        faction: rules.faction(entry.army),
        limits: rules.limits(entry.army),
        minerals: rules.mineralsUsed(entry.army),
        gas: rules.gasUsed(entry.army),
        valid: rules.errors(entry.army).length === 0,
    })),
);

const active = ref(0);
const confirming = ref<string | null>(null);

watch(rows, (list) => {
    active.value = Math.min(active.value, Math.max(list.length - 1, 0));
    confirming.value = null;
});

function remove(key: string): void {
    if (confirming.value !== key) {
        confirming.value = key;

        return;
    }

    removeDeviceArmy(key);
}

useEventListener('keydown', (event: KeyboardEvent) => {
    const list = rows.value;
    const key = event.key.toUpperCase();

    if (key === 'C') {
        event.preventDefault();
        builder.scanArmy();

        return;
    }

    if (!list.length) {
        return;
    }

    const { entry } = list[active.value];

    if (key === 'ARROWDOWN' || key === 'ARROWUP') {
        event.preventDefault();
        active.value =
            (active.value + (key === 'ARROWDOWN' ? 1 : -1) + list.length) %
            list.length;
        confirming.value = null;
    } else if (key === 'ENTER') {
        event.preventDefault();
        builder.loadDeviceArmy(entry);
    } else if (key === 'Y') {
        event.preventDefault();
        builder.playUnsaved(entry.army, entry.list);
    } else if (key === 'DELETE' || key === 'BACKSPACE') {
        event.preventDefault();
        remove(entry.key);
    }
});
</script>

<template>
    <div class="dialog-backdrop" @click.self="builder.openDialog(null)">
        <div
            class="dialog armies-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="device-armies-title"
        >
            <h2 id="device-armies-title" class="dialog-title">
                {{ signedIn ? 'On this device' : 'My armies' }}
                <span class="meta"
                    >{{ rows.length }} {{ rows.length === 1 ? 'army' : 'armies'
                    }}<span v-if="rows.length" class="kb-only">
                        · ↑↓ select · Enter load · Y play · Del delete</span
                    ></span
                >
            </h2>

            <p v-if="!rows.length" class="dialog-empty">
                No armies on this device yet. Scan the QR code on another
                player's phone to add their army here.
            </p>

            <template v-else>
                <p class="dialog-lead">
                    These armies are kept in this browser. Opening one loads it
                    as a new, unsaved army<template
                        v-if="currentListId === null"
                        >, in place of the army you're building now</template
                    >.
                    {{
                        signedIn
                            ? 'Save it there to keep it in your account.'
                            : 'Log in and save it to keep it in your account.'
                    }}
                </p>

                <ul class="army-rows">
                    <li
                        v-for="(row, i) in rows"
                        :key="row.entry.key"
                        class="army-row"
                        :class="{ active: i === active }"
                        :data-race="row.faction.race"
                        @mouseenter="active = i"
                    >
                        <button
                            type="button"
                            class="army-main"
                            @click="builder.loadDeviceArmy(row.entry)"
                        >
                            <span class="army-badge">{{
                                row.faction.abbreviation
                            }}</span>
                            <span class="army-name">
                                {{ row.entry.army.name }}
                                <small>
                                    by {{ row.entry.author }} ·
                                    {{ row.faction.name }} ·
                                    {{
                                        catalog.scales[row.entry.army.scale]
                                            .name
                                    }}
                                    · {{ row.entry.army.units.length }} units
                                </small>
                            </span>
                            <span
                                class="army-res"
                                style="color: var(--mineral)"
                            >
                                {{ row.minerals
                                }}<small>/{{ row.limits.minerals }}</small>
                            </span>
                            <span class="army-res" style="color: var(--gas)">
                                {{ row.gas
                                }}<small>/{{ row.limits.gas }}</small>
                            </span>
                            <span
                                class="army-status"
                                :class="row.valid ? 'ok' : 'bad'"
                            >
                                {{ row.valid ? 'Valid' : 'Needs changes' }}
                            </span>
                            <span class="army-date">Load</span>
                        </button>
                        <button
                            type="button"
                            class="army-share"
                            :aria-label="`Play ${row.entry.army.name}`"
                            @click="
                                builder.playUnsaved(
                                    row.entry.army,
                                    row.entry.list,
                                )
                            "
                        >
                            Play
                        </button>
                        <button
                            type="button"
                            class="army-delete"
                            :class="{ confirm: confirming === row.entry.key }"
                            :aria-label="`Delete ${row.entry.army.name}`"
                            @click="remove(row.entry.key)"
                        >
                            {{
                                confirming === row.entry.key
                                    ? 'Confirm'
                                    : 'Delete'
                            }}
                        </button>
                    </li>
                </ul>
            </template>

            <div class="dialog-actions">
                <button
                    type="button"
                    class="menu-item"
                    @click="builder.scanArmy"
                >
                    <span class="hk">C</span>Scan army code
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
