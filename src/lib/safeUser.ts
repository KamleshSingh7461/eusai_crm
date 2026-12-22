/** Drops sign-in secrets from a user record. Use it whenever a whole user row is sent to a browser or the app. */
export function safeUser<T extends object>(user: T): Omit<T, 'password' | 'emailVerified'> {
    const copy = { ...user } as Record<string, unknown>;
    delete copy.password;
    delete copy.emailVerified;
    return copy as Omit<T, 'password' | 'emailVerified'>;
}
