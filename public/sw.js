/*
 * Keeps play mode working without a connection. Everything it serves was saved by the page
 * (resources/js/lib/play/offline.ts); it never stores anything itself and leaves every other
 * page of the site alone.
 */
const SHELL = '/play';
const PLAY_PAGES =
    /^\/(play|builder\/play|armies\/\d+\/play|shared\/[^/]+\/play)\/?$/;
const SLOW_CONNECTION = 5000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) =>
    event.waitUntil(self.clients.claim()),
);

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    if (request.method !== 'GET' || url.origin !== self.location.origin) {
        return;
    }

    if (request.mode === 'navigate') {
        if (PLAY_PAGES.test(url.pathname)) {
            event.respondWith(
                url.pathname === SHELL ? saved(request) : playPage(request),
            );
        }
    } else if (
        url.pathname.startsWith('/build/') ||
        (url.pathname.startsWith('/cards/') && fromPlayPage(request))
    ) {
        event.respondWith(saved(request));
    }
});

/** The saved copy when there is one, otherwise the network. */
async function saved(request) {
    const key = new URL(request.url).pathname;

    return (await caches.match(key, { ignoreVary: true })) ?? fetch(request);
}

/** A page with an army comes from the server; without a usable connection, play mode opens with what is saved. */
async function playPage(request) {
    const shell = await caches.match(SHELL, { ignoreVary: true });

    if (!shell) {
        return fetch(request);
    }

    try {
        return await Promise.race([
            fetch(request),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Slow')), SLOW_CONNECTION),
            ),
        ]);
    } catch {
        return shell;
    }
}

/** Card pictures in the builder always come from the server, so new art shows up there. */
function fromPlayPage(request) {
    return (
        request.referrer !== '' &&
        PLAY_PAGES.test(new URL(request.referrer).pathname)
    );
}
