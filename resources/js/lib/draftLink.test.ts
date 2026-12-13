import { describe, expect, it } from 'vitest';
import { encodeDraft } from '@/lib/draftLink';
import type { ArmyDraft } from '@/types/army';

const decode = (value: string): unknown =>
    JSON.parse(
        new TextDecoder().decode(
            Uint8Array.from(
                atob(value.replace(/-/g, '+').replace(/_/g, '/')),
                (char) => char.charCodeAt(0),
            ),
        ),
    );

describe('encodeDraft', () => {
    it('round-trips an army, accents included, as URL-safe text', () => {
        const draft: ArmyDraft = {
            name: 'Tâldarim ?? raiders/+',
            faction: 'raynors-raiders',
            scale: 'skirmish',
            tactical_cards: ['orbital-command'],
            units: [{ unit: 'marine', composition: 3, upgrades: [7, 8] }],
            missions: [],
            deployments: [],
        };

        const encoded = encodeDraft(draft);

        expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
        expect(decode(encoded)).toEqual(draft);
    });
});
