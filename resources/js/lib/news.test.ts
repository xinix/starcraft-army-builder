import { describe, expect, it } from 'vite-plus/test';
import changelog from '../../../CHANGELOG.md?raw';
import { NEWS } from '@/lib/news';

/** Releases in the changelog with a "New" section, newest first. */
const featureReleases = changelog
    .split(/^## v/m)
    .slice(1)
    .filter((release) => /^### ✨ New/m.test(release))
    .map((release) => {
        const [version, date] = release.split('\n')[0].split(' - ');

        return { version, date };
    });

describe('homepage news', () => {
    it('announces every release with new features, newest first', () => {
        // The list starts at v0.5.0; older releases are only in the changelog.
        const first = featureReleases.findIndex(
            ({ version }) => version === '0.5.0',
        );

        expect(first).toBeGreaterThanOrEqual(0);
        expect(NEWS.map(({ version, date }) => ({ version, date }))).toEqual(
            featureReleases.slice(0, first + 1),
        );
    });
});
