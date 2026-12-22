import { createHash, randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import { isLocal } from '@/lib/env';

// "Continue with Google" in the mobile app:
//  1. The app makes a secret, keeps it, and opens /mobile-signin with only the secret's hash.
//  2. The website's normal Google sign-in runs, with all its rules (company domains, invited, not suspended).
//  3. /api/auth/mobile/google/finish sends the app a code that lasts two minutes.
//  4. The app swaps the code and its secret for a sign-in token. A stolen code is useless without the secret.

// A different signing key from the sign-in tokens, so a code can never be used as one.
const key = () => {
    const value = process.env.NEXTAUTH_SECRET;
    if (!value) throw new Error('NEXTAUTH_SECRET is not set');
    return `${value}:mobile-google-code`;
};

export const validChallenge = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);

/** Codes are only ever sent to the EUSAI app, or to Expo Go while developing. */
export const validReturn = (v: unknown): v is string =>
    typeof v === 'string' && (/^eusai:\/\/\/?google$/.test(v) || (isLocal && /^exp:\/\/[a-z0-9.-]+(:\d+)?\/--\/google$/i.test(v)));

export const issueCode = (userId: string, challenge: string) =>
    jwt.sign({ challenge }, key(), { subject: userId, jwtid: randomUUID(), expiresIn: '2m' });

// used codes, kept until they would have expired anyway (one process per environment, as in rateLimit.ts)
const store = globalThis as unknown as { __usedGoogleCodes?: Map<string, number> };
const used = (store.__usedGoogleCodes ??= new Map());

/** The user id a code was issued for, or null if it is wrong, expired or already used. */
export function redeemCode(code: unknown, verifier: unknown): string | null {
    if (typeof code !== 'string' || typeof verifier !== 'string') return null;
    try {
        const c = jwt.verify(code, key()) as { sub: string; jti: string; challenge: string };
        if (createHash('sha256').update(verifier).digest('hex') !== c.challenge) return null;
        const now = Date.now();
        for (const [id, until] of used) if (until < now) used.delete(id);
        if (used.has(c.jti)) return null;
        used.set(c.jti, now + 3 * 60_000);
        return c.sub;
    } catch {
        return null;
    }
}
