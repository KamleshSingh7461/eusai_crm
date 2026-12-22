// App store reviewers sign in with an address on this domain. Their requests are answered by a second copy of
// the app (npm run demo:start) with its own database and secret, so they never reach real company data.
export const DEMO_ORIGIN = 'http://127.0.0.1:3001';
/** Marks a request that has already been passed on, so the demo copy answers it itself. Grants nothing. */
export const DEMO_HEADER = 'x-eusai-demo';

export const isDemoEmail = (email: unknown) => typeof email === 'string' && email.trim().toLowerCase().endsWith('@demo.eusaiteam.com');

/**
 * True when a Bearer token says it belongs to a demo account. The signature is not checked here: this only picks
 * which copy answers, and that copy checks the token with its own secret.
 */
export function isDemoToken(authorization: string | null) {
    const payload = authorization?.startsWith('Bearer ') ? authorization.slice(7).split('.')[1] : undefined;
    if (!payload) return false;
    try {
        return isDemoEmail(JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).email);
    } catch {
        return false;
    }
}
