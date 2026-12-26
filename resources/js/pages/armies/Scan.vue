<script setup lang="ts">
import { Head, router } from '@inertiajs/vue3';
import { useEventListener } from '@vueuse/core';
import type jsQR from 'jsqr';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { sharedToken } from '@/lib/scanCode';
import { create as builder, shared } from '@/routes/armies';

/**
 * Scan the QR code of a shared army with the camera, then open that army. Every browser uses the
 * same decoder: Safari and Firefox have none built in. Pictures never leave the device.
 */
type Status = 'starting' | 'scanning' | 'opening' | 'blocked' | 'no-camera';

const SCAN_EVERY = 150;
/** Enough detail for a code held at arm's length, small enough for a slow phone. */
const CAMERA_SIZE = 640;
const PHOTO_SIZE = 1200;

const status = ref<Status>('starting');
const message = ref('');
const video = ref<HTMLVideoElement>();
/** Made on first use: the page can also render on a server. */
let canvas: HTMLCanvasElement | undefined;

let decode: typeof jsQR | undefined;
let stream: MediaStream | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let left = false;
/** A code that failed is not tried again while the camera still sees it. */
let failed: { text: string; at: number } | undefined;
const RETRY_AFTER = 5000;

const lead = computed(() => {
    switch (status.value) {
        case 'starting':
            return 'Starting the camera. Allow it when your browser asks.';
        case 'opening':
            return 'Army found. Opening it.';
        case 'blocked':
            return "The camera is blocked. Allow it for this site in your browser settings and try again, open your phone's own camera app and scan with that, or choose a photo of the code.";
        case 'no-camera':
            return "No camera is available here. Scan the code with your phone's own camera app, or choose a photo of the code.";
        default:
            return "Point the camera at the QR code on the other player's screen.";
    }
});

function read(
    source: CanvasImageSource,
    [x, y, width, height]: [number, number, number, number],
    size: number,
): string | null {
    canvas ??= document.createElement('canvas');
    const scale = Math.min(1, size / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(
        source,
        x,
        y,
        width,
        height,
        0,
        0,
        canvas.width,
        canvas.height,
    );
    const image = context.getImageData(0, 0, canvas.width, canvas.height);

    return (
        decode?.(image.data, image.width, image.height, {
            inversionAttempts: 'dontInvert',
        })?.data || null
    );
}

/** Open the scanned army; the code itself is only ever used for its token. */
function open(text: string): boolean {
    const token = sharedToken(text, window.location.host);

    if (!token) {
        message.value = 'That QR code is not an army from this site.';

        return false;
    }

    status.value = 'opening';
    message.value = '';

    const fail = (reason: string) => {
        failed = { text, at: Date.now() };
        message.value = reason;
        status.value = 'scanning';
        void start();

        return false;
    };

    router.visit(shared(token), {
        onHttpException: (response) =>
            fail(
                response.status === 404
                    ? 'This army is no longer shared. Ask for a new code.'
                    : 'The army could not be opened. Try again.',
            ),
        onNetworkError: () =>
            fail('No connection. Opening an army needs internet once.'),
    });

    return true;
}

function scan(): void {
    clearTimeout(timer);

    if (left || status.value !== 'scanning') {
        return;
    }

    const el = video.value;

    if (el && el.readyState >= el.HAVE_CURRENT_DATA && el.videoWidth) {
        // The square in the middle, which is what the viewfinder shows.
        const side = Math.min(el.videoWidth, el.videoHeight);
        const text = read(
            el,
            [
                (el.videoWidth - side) / 2,
                (el.videoHeight - side) / 2,
                side,
                side,
            ],
            CAMERA_SIZE,
        );

        const again =
            failed?.text === text && Date.now() - failed.at < RETRY_AFTER;

        if (text && !again && open(text)) {
            // Keeps the picture on screen while the army opens; leaving the page stops the camera.
            el.pause();

            return;
        }
    }

    timer = setTimeout(scan, SCAN_EVERY);
}

function stop(): void {
    clearTimeout(timer);
    stream?.getTracks().forEach((track) => track.stop());
    stream = undefined;
}

async function start(): Promise<void> {
    stop();

    // Missing altogether on a page without HTTPS.
    if (!navigator.mediaDevices?.getUserMedia) {
        status.value = 'no-camera';

        return;
    }

    try {
        const camera = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'environment',
                width: { ideal: 1280 },
                height: { ideal: 720 },
            },
        });

        if (left) {
            camera.getTracks().forEach((track) => track.stop());

            return;
        }

        stream = camera;
        video.value!.srcObject = camera;
        await video.value!.play();
        status.value = 'scanning';
        scan();
    } catch (error) {
        if (left) {
            return;
        }

        stop();
        status.value =
            error instanceof DOMException && error.name === 'NotAllowedError'
                ? 'blocked'
                : 'no-camera';
    }
}

async function readPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';

    if (!file) {
        return;
    }

    try {
        const photo = await createImageBitmap(file);
        const text = read(photo, [0, 0, photo.width, photo.height], PHOTO_SIZE);
        photo.close();

        if (!text) {
            message.value =
                'No QR code found in that photo. Try one that is closer and sharper.';
        } else if (open(text)) {
            stop();
        }
    } catch {
        message.value = 'That photo could not be opened.';
    }
}

onMounted(async () => {
    decode = (await import('jsqr')).default;

    if (!left) {
        void start();
    }
});

onBeforeUnmount(() => {
    left = true;
    stop();
});

/** Phones take the camera away from a page in the background. */
useEventListener(
    () => document,
    'visibilitychange',
    () => {
        if (document.hidden) {
            stop();
        } else if (status.value === 'scanning' || status.value === 'starting') {
            void start();
        }
    },
);

const goBack = (): void =>
    window.history.length > 1 ? window.history.back() : router.visit(builder());

useEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
        event.preventDefault();
        goBack();
    }
});
</script>

<template>
    <Head title="Scan army code" />

    <div class="page-center">
        <section class="dialog scan-dialog" aria-labelledby="scan-title">
            <h1 id="scan-title" class="dialog-title">Scan army code</h1>
            <p class="dialog-lead" role="status">{{ lead }}</p>

            <div
                v-show="!['blocked', 'no-camera'].includes(status)"
                class="scan-view"
                :class="status"
            >
                <video ref="video" muted playsinline aria-label="Camera" />
            </div>

            <p v-if="message" class="scan-message" role="alert">
                {{ message }}
            </p>

            <div class="menu-items">
                <button
                    v-if="status === 'blocked'"
                    type="button"
                    class="menu-item"
                    @click="start"
                >
                    Try the camera again
                </button>
                <label class="menu-item scan-photo">
                    Choose a photo
                    <input type="file" accept="image/*" @change="readPhoto" />
                </label>
            </div>

            <button type="button" class="menu-item return" @click="goBack">
                <span class="hk">Esc</span>Back
            </button>
        </section>
    </div>
</template>
