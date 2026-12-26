/**
 * The share token in the text of a scanned QR code, or null when the code isn't a shared army
 * of this site. Only the token is used, so a code can never send the player to another site.
 */
export function sharedToken(text: string, host: string): string | null {
    let url: URL;

    try {
        url = new URL(text.trim());
    } catch {
        return null;
    }

    if (url.host !== host) {
        return null;
    }

    return /^\/shared\/([A-Za-z0-9]{24})\/?$/.exec(url.pathname)?.[1] ?? null;
}
