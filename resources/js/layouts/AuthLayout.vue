<script setup lang="ts">
import GameLayout from '@/layouts/GameLayout.vue';

const { title = '', description = '' } = defineProps<{
    title?: string;
    description?: string;
}>();
</script>

<template>
    <GameLayout>
        <div class="page-center">
            <section class="dialog auth-dialog" aria-labelledby="auth-title">
                <h1 id="auth-title" class="dialog-title">{{ title }}</h1>
                <p v-if="description" class="dialog-lead">{{ description }}</p>
                <slot />
            </section>
        </div>
    </GameLayout>
</template>
