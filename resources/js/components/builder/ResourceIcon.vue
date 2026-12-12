<script setup lang="ts">
defineProps<{ type: 'minerals' | 'gas' | 'slots' }>();
</script>

<template>
    <svg v-if="type === 'minerals'" viewBox="0 0 20 20" aria-hidden="true">
        <path
            d="M4 16 L7 4 L10 9 L13 2 L16 16Z"
            fill="currentColor"
            opacity=".9"
        />
        <path
            d="M7 4 L10 9 L13 2"
            stroke="#fff"
            stroke-width=".8"
            fill="none"
            opacity=".6"
        />
    </svg>
    <svg v-else-if="type === 'gas'" viewBox="0 0 20 20" aria-hidden="true">
        <rect
            x="5"
            y="3"
            width="10"
            height="15"
            rx="2"
            fill="currentColor"
            opacity=".9"
        />
        <rect x="7" y="1" width="6" height="3" fill="currentColor" />
        <path
            d="M7 8 H13 M7 11 H13"
            stroke="#000"
            stroke-width="1"
            opacity=".5"
        />
    </svg>
    <svg v-else viewBox="0 0 20 20" aria-hidden="true">
        <path
            d="M3 4 H17 V8 H3Z M3 10 H17 V14 H3Z M6 16 H14 V18 H6Z"
            fill="currentColor"
        />
    </svg>
</template>
