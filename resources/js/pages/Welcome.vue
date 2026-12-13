<script setup lang="ts">
import { Head, Link, router } from '@inertiajs/vue3';
import { useEventListener } from '@vueuse/core';
import { dashboard, login } from '@/routes';
import { register } from '@/routes';
import { create as builder } from '@/routes/armies';
import { APP_VERSION } from '@/lib/version';

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    if (event.key.toLowerCase() === 'b' && !event.ctrlKey && !event.metaKey) {
        router.visit(builder());
    }
});
</script>

<template>
    <Head title="Welcome" />

    <div class="sc welcome dark" data-race="terran">
        <header class="topbar">
            <span class="brand"
                >ARMY BUILDER<small
                    >STARCRAFT TMG<span class="ver"
                        >v{{ APP_VERSION }}</span
                    ></small
                ></span
            >
            <div class="spacer" />
            <Link
                v-if="$page.props.auth.user"
                :href="dashboard()"
                class="menu-btn"
                >MY ARMIES</Link
            >
            <template v-else>
                <Link :href="login()" class="menu-btn">LOG IN</Link>
                <Link :href="register()" class="menu-btn">REGISTER</Link>
            </template>
        </header>

        <main class="main welcome-main">
            <h1>Build your army</h1>
            <p>
                Pick a faction, buy tactical cards with vespene gas, recruit
                units with minerals and choose the mission and deployment cards
                you bring to the table. The builder checks the army building
                rules as you go.
            </p>
            <Link :href="builder()" class="welcome-cta"
                ><kbd>B</kbd> Open the builder</Link
            >
            <p class="welcome-small">
                Building works without an account. Log in to save and manage
                your army lists.
            </p>
        </main>

        <footer class="welcome-legal">
            <p>
                Unofficial, fan-made army builder. Not affiliated with or
                endorsed by Blizzard Entertainment or Archon.
            </p>
            <p>
                StarCraft is a trademark of Blizzard Entertainment, Inc.
                StarCraft: Tabletop Miniature Game is made by Archon under
                licence from Blizzard. All names, card data and trademarks
                belong to their respective owners.
            </p>
        </footer>
    </div>
</template>
