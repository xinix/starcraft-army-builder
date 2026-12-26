import { describe, expect, it } from 'vite-plus/test';
import { sharedToken } from '@/lib/scanCode';

const HOST = 'sctmg-builder.com';
const TOKEN = 'aB3dE6gH9jK2mN5pQ8sT1vW4';

describe('sharedToken', () => {
    it('reads the token of a shared army', () => {
        expect(sharedToken(`https://${HOST}/shared/${TOKEN}`, HOST)).toBe(
            TOKEN,
        );
        expect(sharedToken(` https://${HOST}/shared/${TOKEN}/ `, HOST)).toBe(
            TOKEN,
        );
    });

    it.each([
        ['another site', `https://example.com/shared/${TOKEN}`],
        ['another page', `https://${HOST}/builder`],
        ['a page below the army', `https://${HOST}/shared/${TOKEN}/print`],
        ['a token of the wrong length', `https://${HOST}/shared/abc`],
        ['plain text', 'Marines'],
        ['an empty code', ''],
    ])('refuses %s', (_, text) => {
        expect(sharedToken(text, HOST)).toBeNull();
    });
});
