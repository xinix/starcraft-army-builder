<script setup lang="ts">
import { computed } from 'vue';
import DeploymentCardTile from '@/components/builder/cards/DeploymentCardTile.vue';
import MissionCardTile from '@/components/builder/cards/MissionCardTile.vue';
import PrintedCard from '@/components/builder/cards/PrintedCard.vue';
import { useBuilder } from '@/composables/useArmyBuilder';
import { useKeyboardLayout } from '@/composables/useKeyboardLayout';
import { DEPLOYMENT_PAIRS, deploymentFace, missionFace } from '@/lib/cardArt';

const builder = useBuilder();
const { catalog, draft, state, rules, scenarioCardArt } = builder;
const { label } = useKeyboardLayout();

/** Command card cell of the CARDS toggle. */
const CARDS_CELL = 12;

/** Name of the layout on the other side of a deployment card. */
function otherSide(slug: string): string | undefined {
    const other = DEPLOYMENT_PAIRS.find((pair) => pair.includes(slug))?.find(
        (s) => s !== slug,
    );

    return other ? rules.deployments.get(other)?.name : undefined;
}

/** Select the card, or open it in the card viewer when it is already selected. */
function pick(kind: 'mission' | 'deployment', slug: string): void {
    if (isSelected(kind, slug)) {
        builder.viewCards();

        return;
    }

    builder.select({ kind, slug });
}

const scale = computed(() => catalog.scales[draft.value.scale]);
const otherScale = computed(() =>
    draft.value.scale === 'standard' ? 'Skirmish' : 'Standard',
);
const deploymentPool = computed(() =>
    catalog.deployments.filter((d) => d.scale === draft.value.scale),
);

const isSelected = (kind: 'mission' | 'deployment', slug: string): boolean =>
    state.selection?.kind === kind && state.selection.slug === slug;
</script>

<template>
    <div class="board scenario-board">
        <div>
            <div class="view-toggle" role="group" aria-label="Card display">
                <button
                    type="button"
                    class="chip"
                    :class="{ on: !scenarioCardArt }"
                    :aria-pressed="!scenarioCardArt"
                    @click="scenarioCardArt = false"
                >
                    Summary
                </button>
                <button
                    type="button"
                    class="chip"
                    :class="{ on: scenarioCardArt }"
                    :aria-pressed="scenarioCardArt"
                    @click="scenarioCardArt = true"
                >
                    Printed cards
                </button>
                <span class="kb-only meta">
                    <span class="k">{{ label(CARDS_CELL) }}</span> Switch
                    <span class="k">I</span> Open selected card
                </span>
            </div>

            <div class="sec">
                <h2 class="sec-h">
                    Mission cards
                    <span
                        class="meta"
                        :style="{
                            color:
                                draft.missions.length === 2
                                    ? 'var(--gas)'
                                    : 'var(--warn)',
                        }"
                    >
                        {{ draft.missions.length }} / 2
                    </span>
                    <span class="meta"
                        >you bring 2, the draft decides which one is
                        played</span
                    >
                </h2>
                <div class="row">
                    <template v-for="i in [0, 1]" :key="i">
                        <PrintedCard
                            v-if="draft.missions[i] && scenarioCardArt"
                            :face="missionFace(draft.missions[i], draft.scale)"
                            :alt="`${rules.missions.get(draft.missions[i])?.name} mission card, ${draft.scale} side`"
                            :selected="isSelected('mission', draft.missions[i])"
                            @click="pick('mission', draft.missions[i])"
                        />
                        <MissionCardTile
                            v-else-if="draft.missions[i]"
                            :mission="rules.missions.get(draft.missions[i])!"
                            :scale="draft.scale"
                            :selected="isSelected('mission', draft.missions[i])"
                            @click="
                                builder.select({
                                    kind: 'mission',
                                    slug: draft.missions[i],
                                })
                            "
                        />
                        <div v-else class="card scard empty">
                            <div class="cat">Mission card {{ i + 1 }}</div>
                            <div class="ttl" style="color: var(--dim)">
                                Empty
                            </div>
                            <p class="note">
                                Pick one from the command card or the card pool.
                            </p>
                        </div>
                    </template>
                </div>
            </div>

            <div class="sec">
                <h2 class="sec-h">
                    Deployment cards
                    <span
                        class="meta"
                        :style="{
                            color:
                                draft.deployments.length === 2
                                    ? 'var(--gas)'
                                    : 'var(--warn)',
                        }"
                    >
                        {{ draft.deployments.length }} / 2
                    </span>
                    <span class="meta">{{ scale.name }} side</span>
                </h2>
                <div class="row">
                    <template v-for="i in [0, 1]" :key="i">
                        <PrintedCard
                            v-if="draft.deployments[i] && scenarioCardArt"
                            :face="deploymentFace(draft.deployments[i])"
                            :alt="`${rules.deployments.get(draft.deployments[i])?.name} deployment card: map layout`"
                            :selected="
                                isSelected('deployment', draft.deployments[i])
                            "
                            @click="pick('deployment', draft.deployments[i])"
                        />
                        <DeploymentCardTile
                            v-else-if="draft.deployments[i]"
                            :deployment="
                                rules.deployments.get(draft.deployments[i])!
                            "
                            :scale="scale"
                            :other-side="otherSide(draft.deployments[i])"
                            :selected="
                                isSelected('deployment', draft.deployments[i])
                            "
                            @click="
                                builder.select({
                                    kind: 'deployment',
                                    slug: draft.deployments[i],
                                })
                            "
                        />
                        <div v-else class="card scard empty">
                            <div class="cat">Deployment card {{ i + 1 }}</div>
                            <div class="ttl" style="color: var(--dim)">
                                Empty
                            </div>
                            <p class="note">
                                Pick one from the command card or the card pool.
                            </p>
                        </div>
                    </template>
                </div>
            </div>

            <p v-if="scenarioCardArt" class="cv-credit pc-credit">
                Cards © Archon and Blizzard Entertainment, shown with Archon's
                permission. Click a selected card to enlarge it.
            </p>
        </div>

        <div class="sec">
            <h2 class="sec-h">Card pool</h2>
            <div class="pool">
                <span class="pl">Missions</span>
                <button
                    v-for="mission in catalog.missions"
                    :key="mission.slug"
                    type="button"
                    class="chip"
                    :class="{ on: draft.missions.includes(mission.slug) }"
                    @click="builder.toggleScenarioCard('mission', mission.slug)"
                >
                    {{ mission.name }}
                </button>
            </div>
            <div class="pool">
                <span class="pl">Deployments · {{ scale.name }}</span>
                <button
                    v-for="deployment in deploymentPool"
                    :key="deployment.slug"
                    type="button"
                    class="chip"
                    :class="{ on: draft.deployments.includes(deployment.slug) }"
                    @click="
                        builder.toggleScenarioCard(
                            'deployment',
                            deployment.slug,
                        )
                    "
                >
                    {{ deployment.name }}
                </button>
            </div>
            <p
                class="note"
                style="
                    color: var(--sc-muted);
                    font-size: 13px;
                    margin-top: 14px;
                "
            >
                Deployment cards are double-sided: the other side of each card
                is a {{ otherScale }} layout. Switch the engagement scale (F1)
                to see those.
            </p>
        </div>
    </div>
</template>
