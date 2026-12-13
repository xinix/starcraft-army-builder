import type { ArmyDraft } from '@/types/army';

/**
 * Encode an army as base64url JSON for the "army" query parameter of the draft print page.
 * PrintArmyDraftRequest decodes it; UTF-8 first, so army names with accents survive.
 */
export function encodeDraft(draft: ArmyDraft): string {
    const bytes = new TextEncoder().encode(JSON.stringify(draft));
    let binary = '';

    for (const byte of bytes) {
        binary += String.fromCharCode(byte);
    }

    return btoa(binary)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}
