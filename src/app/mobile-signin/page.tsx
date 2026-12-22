"use client";

import { Suspense, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';

// Opened by the mobile app's "Continue with Google". See src/lib/mobileGoogle.ts.
function Go() {
    const params = useSearchParams();
    const started = useRef(false);
    useEffect(() => {
        if (started.current) return;
        started.current = true;
        const next = new URLSearchParams({ challenge: params.get('challenge') || '', return: params.get('return') || '' });
        signIn('google', { callbackUrl: `/api/auth/mobile/google/finish?${next}` });
    }, [params]);
    return <p className="text-sm text-zinc-400">Opening Google sign-in…</p>;
}

export default function MobileSignInPage() {
    return <main className="flex min-h-dvh items-center justify-center bg-[#10121A]"><Suspense><Go /></Suspense></main>;
}
