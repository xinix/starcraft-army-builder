<script setup lang="ts">
import { unitPortrait } from '@/lib/cardArt';
import { UNIT_KEYS, UNITS } from '@/lib/learn/scene';
import { GEAR } from '@/lib/learn/steps';

/** Everything to put ready before the first round: units, cards, terrain and the rest. */
const armies = [
    { side: 'you', name: 'Terran', cards: GEAR.cards.terran },
    { side: 'opponent', name: 'Zerg', cards: GEAR.cards.zerg },
].map((army) => ({
    ...army,
    units: UNIT_KEYS.filter((key) => UNITS[key].side === army.side).map(
        (key) => ({ key, ...UNITS[key], upgrade: GEAR.upgrades[key] }),
    ),
}));
</script>

<template>
    <section class="lt-gear">
        <h2 class="pm-h">What you need</h2>
        <div class="lt-armies">
            <div
                v-for="army in armies"
                :key="army.side"
                :class="['lt-army', army.side]"
            >
                <h3>{{ army.name }}</h3>
                <ul>
                    <li v-for="unit in army.units" :key="unit.key">
                        <img :src="unitPortrait(unit.slug)" alt="" />
                        <span
                            ><b>{{ unit.models }} {{ unit.name }}</b>
                            <small v-if="unit.upgrade">{{
                                unit.upgrade
                            }}</small></span
                        >
                    </li>
                </ul>
                <p>{{ army.cards }}</p>
            </div>
        </div>
        <h3>Terrain</h3>
        <ul class="lt-pieces">
            <li v-for="piece in GEAR.terrain" :key="piece.kind">
                <i :class="piece.kind" aria-hidden="true" />
                <span
                    ><b>{{ piece.count }} {{ piece.name }}</b>
                    <small>{{ piece.text }}</small></span
                >
            </li>
        </ul>
        <h3>On the table</h3>
        <ul class="lt-bullets">
            <li v-for="item in GEAR.table" :key="item">{{ item }}</li>
        </ul>
        <p class="pm-small">
            No terrain yet? Boxes or books of about that size work fine. Other
            units? Follow the same steps with the numbers on your own cards.
        </p>
    </section>
</template>
