import crypto from 'node:crypto';

/** SHA-256 of a raw token. Only the hash is stored, so a database read doesn't expose a usable link. */
export function hashToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
}

/** A new one-time token that expires after `ttlMs`: the raw value goes in the email, only its hash is stored. */
export function newOneTimeToken(ttlMs: number) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    return {
        rawToken,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + ttlMs),
    };
}
