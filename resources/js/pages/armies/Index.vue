<script setup lang="ts">
import { Head, Link, router } from '@inertiajs/vue3';
import { Plus, Trash2 } from '@lucide/vue';
import {
    destroy,
    edit,
} from '@/actions/App/Http/Controllers/ArmyListController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { create as builder } from '@/routes/armies';
import type { ArmyListSummary } from '@/types/army';

defineProps<{
    armyLists: ArmyListSummary[];
}>();

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'My armies', href: dashboard() }],
    },
});

const raceColour = {
    terran: 'text-sky-500',
    zerg: 'text-fuchsia-500',
    protoss: 'text-amber-500',
} as const;

const dateFormat = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'short',
    timeStyle: 'short',
});

function remove(list: ArmyListSummary): void {
    if (confirm(`Delete "${list.name}"?`)) {
        router.delete(destroy.url(list.id), { preserveScroll: true });
    }
}
</script>

<template>
    <Head title="My armies" />

    <div class="flex flex-col gap-4 p-4">
        <div class="flex items-center justify-between">
            <h1 class="text-xl font-semibold">My armies</h1>
            <Button as-child>
                <Link :href="builder()"><Plus class="size-4" /> New army</Link>
            </Button>
        </div>

        <p v-if="!armyLists.length" class="text-muted-foreground">
            No saved army lists yet. Open the builder to create your first one.
        </p>

        <div v-else class="overflow-hidden rounded-xl border">
            <table class="w-full text-sm">
                <thead class="bg-muted/50 text-left text-muted-foreground">
                    <tr>
                        <th class="px-4 py-2 font-medium">Name</th>
                        <th class="px-4 py-2 font-medium">Faction</th>
                        <th class="px-4 py-2 font-medium">Scale</th>
                        <th class="px-4 py-2 text-right font-medium">
                            Minerals
                        </th>
                        <th class="px-4 py-2 text-right font-medium">Gas</th>
                        <th class="px-4 py-2 text-right font-medium">Units</th>
                        <th class="px-4 py-2 font-medium">Status</th>
                        <th class="px-4 py-2 font-medium">Updated</th>
                        <th class="px-4 py-2" />
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="list in armyLists"
                        :key="list.id"
                        class="border-t"
                    >
                        <td class="px-4 py-2 font-medium">
                            <Link
                                :href="edit(list.id)"
                                class="hover:underline"
                                >{{ list.name }}</Link
                            >
                        </td>
                        <td
                            class="px-4 py-2"
                            :class="raceColour[list.faction.race]"
                        >
                            {{ list.faction.name }}
                        </td>
                        <td class="px-4 py-2 capitalize">{{ list.scale }}</td>
                        <td class="px-4 py-2 text-right tabular-nums">
                            {{ list.minerals.used }} / {{ list.minerals.limit }}
                        </td>
                        <td class="px-4 py-2 text-right tabular-nums">
                            {{ list.gas.used }} / {{ list.gas.limit }}
                        </td>
                        <td class="px-4 py-2 text-right tabular-nums">
                            {{ list.unit_count }}
                        </td>
                        <td class="px-4 py-2">
                            <Badge
                                :variant="
                                    list.is_valid ? 'secondary' : 'destructive'
                                "
                            >
                                {{ list.is_valid ? 'Valid' : 'Needs changes' }}
                            </Badge>
                        </td>
                        <td
                            class="px-4 py-2 text-muted-foreground tabular-nums"
                        >
                            {{
                                list.updated_at
                                    ? dateFormat.format(
                                          new Date(list.updated_at),
                                      )
                                    : ''
                            }}
                        </td>
                        <td class="px-4 py-2 text-right">
                            <Button
                                variant="ghost"
                                size="icon"
                                :aria-label="`Delete ${list.name}`"
                                @click="remove(list)"
                            >
                                <Trash2 class="size-4" />
                            </Button>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>
