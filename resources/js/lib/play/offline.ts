import {
    cardThumb,
    deploymentFace,
    deploymentMap,
    missionFace,
    tacticalCards,
    unitCards,
    unitPortrait,
} from '@/lib/cardArt';
import { APP_VERSION } from '@/lib/version';
import type { Deployment, Mission } from '@/types/army';
import type { PlayArmy } from '@/types/play';

/**
 * Saving play mode on the device. The page does all the saving, so it can show progress;
 * public/sw.js only answers from what is saved here. Cache names must start with "play-".
 */
const APP_CACHE = 'play-app';
const CARD_CACHE = `play-cards-${APP_VERSION}`;
const SHELL = '/play';

const DOWNLOADS_AT_ONCE = 6;
const TIMEOUT = 30_000;

export const canSaveOffline = (): boolean =>
    'serviceWorker' in navigator && 'caches' in window;

/** Every picture a game with this army can show, for its own scale. */
export function cardImages(
    army: PlayArmy,
    missions: Mission[],
    deployments: Deployment[],
): string[] {
    const { faction } = army;
    const cards = [
        ...tacticalCards(faction, 'faction'),
        ...army.tactical_cards.flatMap((card) => tacticalCards(card)),
        ...army.units.flatMap((unit) => unitCards(unit)),
        ...army.tokens.flatMap((token) => unitCards(token)),
    ];

    return [
        ...new Set([
            ...[...army.units, ...army.tokens].map((unit) =>
                unitPortrait(unit.slug),
            ),
            ...[faction, ...army.tactical_cards].map((card) =>
                cardThumb(card.slug),
            ),
            ...cards.flatMap((card) => card.faces.map((face) => face.src)),
            ...missions
                .filter((mission) => mission.sides[army.scale])
                .map((mission) => missionFace(mission.slug, army.scale).src),
            ...deployments
                .filter((deployment) => deployment.scale === army.scale)
                .flatMap((deployment) => [
                    deploymentMap(deployment.slug),
                    deploymentFace(deployment.slug).src,
                ]),
        ]),
    ];
}

/** Paths of the built scripts, styles and fonts named in a page or stylesheet. */
export const buildFiles = (source: string): string[] => [
    ...new Set(
        [...source.matchAll(/\/build\/assets\/[\w.-]+/g)].map(
            (match) => match[0],
        ),
    ),
];

async function download(url: string, init?: RequestInit): Promise<Response> {
    const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(TIMEOUT),
    });

    if (!response.ok) {
        throw new Error(`${url} answered ${response.status}`);
    }

    return response;
}

async function saveMissing(cache: Cache, urls: string[]): Promise<void> {
    for (const url of urls) {
        if (!(await cache.match(url))) {
            await cache.put(url, await download(url));
        }
    }
}

/**
 * Save the page that opens without a connection, with every script, style and font it needs.
 * It is fetched without cookies, so nothing about the signed-in user ends up in it, and stored
 * last, so an interrupted update leaves the previous version working.
 */
async function savePage(): Promise<void> {
    const cache = await caches.open(APP_CACHE);
    const page = await download(SHELL, {
        credentials: 'omit',
        headers: { Accept: 'text/html' },
    });
    const files = new Set(buildFiles(await page.clone().text()));

    if (files.size === 0) {
        // The Vite dev server doesn't build files that could be kept.
        throw new Error('This page has no built files to save.');
    }

    for (const stylesheet of [...files].filter((f) => f.endsWith('.css'))) {
        await saveMissing(cache, [stylesheet]);
        const css = await (await cache.match(stylesheet))!.text();
        buildFiles(css).forEach((file) => files.add(file));
    }

    await saveMissing(cache, [...files]);
    await cache.put(SHELL, page);

    for (const request of await cache.keys()) {
        const { pathname } = new URL(request.url);

        if (pathname !== SHELL && !files.has(pathname)) {
            await cache.delete(request);
        }
    }
}

/** Save the pictures that aren't on the device yet. Returns how many failed. */
async function saveImages(
    urls: string[],
    onProgress: (done: number, total: number) => void,
): Promise<number> {
    const cache = await caches.open(CARD_CACHE);
    const queue = [...urls];
    let done = 0;
    let failed = 0;

    const worker = async () => {
        for (let url = queue.shift(); url; url = queue.shift()) {
            try {
                await saveMissing(cache, [url]);
            } catch {
                failed++;
            }

            onProgress(++done, urls.length);
        }
    };

    await Promise.all(Array.from({ length: DOWNLOADS_AT_ONCE }, worker));

    if (failed === 0) {
        // Pictures from an earlier version stay usable until the new set is complete.
        for (const name of await caches.keys()) {
            if (name.startsWith('play-cards-') && name !== CARD_CACHE) {
                await caches.delete(name);
            }
        }
    }

    return failed;
}

/** Whether the page and every picture are on this device, without asking the network. */
export async function isSaved(urls: string[]): Promise<boolean> {
    if (
        !(await navigator.serviceWorker.getRegistration()) ||
        !(await caches.match(SHELL))
    ) {
        return false;
    }

    const found = await Promise.all(urls.map((url) => caches.match(url)));

    return found.every(Boolean);
}

/** Save everything a game needs. Returns how many pictures are missing; throws when the page can't be saved. */
export async function saveForOffline(
    urls: string[],
    onProgress: (done: number, total: number) => void,
): Promise<number> {
    await navigator.serviceWorker.register('/sw.js');
    await savePage();

    return saveImages(urls, onProgress);
}

/** Ask the browser not to clear the saved game; browsers decide themselves and may say no. */
export async function keepStorage(): Promise<void> {
    try {
        await navigator.storage?.persist?.();
    } catch {
        // The game is still saved, only without the promise to keep it.
    }
}
