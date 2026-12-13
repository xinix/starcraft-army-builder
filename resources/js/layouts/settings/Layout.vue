<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { useCurrentUrl } from '@/composables/useCurrentUrl';
import { toUrl } from '@/lib/utils';
import { edit as editKeyboard } from '@/routes/keyboard';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
    { title: 'Profile', href: editProfile() },
    { title: 'Security', href: editSecurity() },
    { title: 'Keyboard', href: editKeyboard() },
];

const { isCurrentOrParentUrl } = useCurrentUrl();
</script>

<template>
    <div class="page-center">
        <section
            class="dialog settings-dialog"
            aria-labelledby="settings-title"
        >
            <h1 id="settings-title" class="dialog-title">
                Settings <span class="meta">Profile, account and keyboard</span>
            </h1>

            <div class="settings-grid">
                <nav class="menu-items" aria-label="Settings">
                    <Link
                        v-for="item in sidebarNavItems"
                        :key="toUrl(item.href)"
                        :href="item.href"
                        class="menu-item"
                        :class="{ on: isCurrentOrParentUrl(item.href) }"
                    >
                        {{ item.title }}
                    </Link>
                </nav>

                <div class="settings-body">
                    <slot />
                </div>
            </div>
        </section>
    </div>
</template>
