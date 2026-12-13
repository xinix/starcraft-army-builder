<script setup lang="ts">
import { Link, router, usePage } from '@inertiajs/vue3';
import { useStorage } from '@vueuse/core';
import { Toaster } from '@/components/ui/sonner';
import { home, login, logout, register } from '@/routes';
import { create as builder } from '@/routes/armies';
import { edit as settings } from '@/routes/profile';
import type { BreadcrumbItem } from '@/types';
import type { Race } from '@/types/army';
import { APP_VERSION } from '@/lib/version';

/**
 * The StarCraft II shell for every page outside the builder: top bar, themed backdrop
 * and the race colours of the army the player last worked on.
 * New pages get this layout by default (see app.ts); design rules are in CLAUDE.md.
 */
defineProps<{
    breadcrumbs?: BreadcrumbItem[];
}>();

const page = usePage();
const race = useStorage<Race>('army-builder:race', 'terran');
</script>

<template>
    <div class="sc sc-page dark" :data-race="race">
        <header class="topbar">
            <Link :href="home()" class="brand">
                ARMY BUILDER<small
                    >STARCRAFT TMG<span class="ver"
                        >v{{ APP_VERSION }}</span
                    ></small
                >
            </Link>
            <div class="spacer" />
            <nav class="page-nav" aria-label="Main">
                <Link :href="builder()" class="menu-btn">BUILDER</Link>
                <template v-if="page.props.auth.user">
                    <Link :href="settings()" class="menu-btn">SETTINGS</Link>
                    <Link
                        :href="logout()"
                        as="button"
                        class="menu-btn"
                        data-test="logout-button"
                        @click="router.flushAll()"
                    >
                        LOG OUT
                    </Link>
                </template>
                <template v-else>
                    <Link :href="login()" class="menu-btn">LOG IN</Link>
                    <Link :href="register()" class="menu-btn">REGISTER</Link>
                </template>
            </nav>
        </header>

        <main class="main page-main">
            <slot />
        </main>

        <Toaster theme="dark" position="bottom-center" />
    </div>
</template>
