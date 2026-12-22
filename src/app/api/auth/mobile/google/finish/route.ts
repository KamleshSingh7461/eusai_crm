import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { issueCode, validChallenge, validReturn } from '@/lib/mobileGoogle';

export const dynamic = 'force-dynamic';

// Google sign-in has just finished in the phone's browser: send the app its one-time code.
export async function GET(req: NextRequest) {
    const challenge = req.nextUrl.searchParams.get('challenge');
    const back = req.nextUrl.searchParams.get('return');
    if (!validChallenge(challenge) || !validReturn(back)) return NextResponse.json({ error: 'Open this from the EUSAI app' }, { status: 400 });

    const id = ((await getServerSession(authOptions))?.user as any)?.id;
    const user = id ? await prisma.user.findUnique({ where: { id }, select: { id: true, isSuspended: true } }) : null;
    const answer = user && !user.isSuspended ? `code=${encodeURIComponent(issueCode(user.id, challenge))}` : 'error=signin';

    const res = new NextResponse(null, { status: 302, headers: { Location: `${back}?${answer}`, 'Cache-Control': 'no-store' } });
    // the sign-in was for the app, so don't leave the phone's browser signed in to the CRM
    for (const { name } of req.cookies.getAll()) {
        if (/^(__Secure-)?next-auth\.session-token(\.\d+)?$/.test(name)) res.cookies.set(name, '', { path: '/', maxAge: 0, httpOnly: true, sameSite: 'lax', secure: name.startsWith('__Secure-') });
    }
    return res;
}
