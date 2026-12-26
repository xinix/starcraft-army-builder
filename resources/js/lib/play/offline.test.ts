import deployments from '../../../../database/data/deployments.json';
import missions from '../../../../database/data/missions.json';
import { describe, expect, it } from 'vite-plus/test';
import { buildFiles, cardImages } from '@/lib/play/offline';
import { allUnits, presetArmies, testArmy } from '@/lib/play/testArmy';
import type { Deployment, Mission } from '@/types/army';

const files = new Set(
    Object.keys(import.meta.glob('/public/cards/**/*.webp')).map((path) =>
        path.replace('/public', ''),
    ),
);

describe('saving play mode on the device', () => {
    it('only asks for pictures that exist', () => {
        const armies = [
            ...presetArmies(),
            testArmy({
                faction: 'raynors-raiders',
                scale: 'standard',
                units: allUnits(),
            }),
        ];

        for (const army of armies) {
            const images = cardImages(
                army,
                missions as unknown as Mission[],
                deployments as Deployment[],
            );

            expect(new Set(images).size).toBe(images.length);
            images.forEach((image) =>
                expect(files.has(image), image).toBe(true),
            );
        }
    });

    it('covers every scenario of the army’s scale, not only its own', () => {
        const images = cardImages(
            presetArmies()[0],
            missions as unknown as Mission[],
            deployments as Deployment[],
        );

        expect(images).toContain('/cards/scenario/media-blitz-skirmish.webp');
        expect(images).toContain('/cards/scenario/blood-bath-map.webp');
        expect(images.join()).not.toContain('-standard.webp');
    });

    it('finds the built files in a page and a stylesheet', () => {
        expect(
            buildFiles(
                '<link href="https://x.test/build/assets/app-A1_b.css"><script src="/build/assets/app-C2.js"></script>@font-face{src:url(/build/assets/f-1.woff2)}url("/build/assets/f-1.woff2")',
            ),
        ).toEqual([
            '/build/assets/app-A1_b.css',
            '/build/assets/app-C2.js',
            '/build/assets/f-1.woff2',
        ]);
    });
});
