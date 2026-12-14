import { describe, expect, it } from 'vite-plus/test';
import factions from '../../../database/data/factions.json';
import tacticalCards from '../../../database/data/tactical_cards.json';
import unitProfiles from '../../../database/data/unit_profiles.json';
import units from '../../../database/data/units.json';
import {
    cardThumb,
    tacticalCards as tacticalViews,
    TOKENS,
    unitCards,
    unitPortrait,
} from '@/lib/cardArt';

/** The image files in public/cards, as their public URLs. */
const imageFiles = new Set(
    Object.keys(import.meta.glob('/public/cards/**/*.webp')).map((path) =>
        path.replace(/^\/public/, ''),
    ),
);

describe('card art', () => {
    it('lists the same token cards as unit_profiles.json', () => {
        const links = Object.values(unitProfiles.links).reduce<
            Record<string, string[]>
        >((all, group) => ({ ...all, ...group }), {});

        expect(
            Object.fromEntries(
                Object.entries(TOKENS).map(([slug, tokens]) => [
                    slug,
                    tokens.map((t) => t.slug),
                ]),
            ),
        ).toEqual(links);

        for (const tokens of Object.values(TOKENS)) {
            for (const token of tokens) {
                expect(
                    unitProfiles.tokens[
                        token.slug as keyof typeof unitProfiles.tokens
                    ].name,
                ).toBe(token.name);
            }
        }
    });

    it('has both sides and a portrait for every unit and token', () => {
        for (const unit of units) {
            const files = unitCards(unit).flatMap((card) =>
                card.faces.map((face) => face.src),
            );

            for (const file of [...files, unitPortrait(unit.slug)]) {
                expect(imageFiles.has(file), file).toBe(true);
            }
        }
    });

    it('has both sides and a thumbnail for every tactical and faction card', () => {
        for (const card of [...tacticalCards, ...factions]) {
            const files = tacticalViews(card).flatMap((view) =>
                view.faces.map((face) => face.src),
            );

            for (const file of [...files, cardThumb(card.slug)]) {
                expect(imageFiles.has(file), file).toBe(true);
            }
        }
    });
});
