<script setup lang="ts">
import { playerName } from '@/lib/learn/duo';
import type { Mode, Turn } from '@/lib/learn/duo';

/** Who does what in this step, in order, when two people play. */
defineProps<{ turns: Turn[]; mode: Mode }>();
</script>

<template>
    <ol class="lt-turns" aria-label="What each player does">
        <li
            v-for="(turn, i) in turns"
            :key="i"
            :class="[turn.side, { mine: turn.side === mode }]"
        >
            <b>{{ playerName(turn.side, mode) }}</b>
            <ul>
                <li v-for="task in turn.do" :key="task">{{ task }}</li>
            </ul>
        </li>
    </ol>
</template>
