import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { redeemCode } from '@/lib/mobileGoogle';
import { signMobileToken } from '@/lib/mobileToken';
import { allow, ipOf } from '@/lib/rateLimit';

// POST /api/auth/mobile/google/exchange { code, verifier } : the last step of the app's Google sign-in.
export async function POST(req: Request) {
    const ip = ipOf(req.headers);
    if (ip !== 'unknown' && !allow(`google-exchange:${ip}`, 30, 15 * 60_000)) {
        return NextResponse.json({ error: 'Too many sign-in attempts. Wait 15 minutes and try again.' }, { status: 429 });
    }
    const { code, verifier } = await req.json().catch(() => ({}));
    const id = redeemCode(code, verifier);
    const user = id ? await prisma.user.findUnique({ where: { id }, select: { id: true, email: true, name: true, role: true, image: true, isSuspended: true } }) : null;
    if (!user || user.isSuspended) return NextResponse.json({ error: "Google sign-in didn't finish. Try again." }, { status: 400 });
    const { isSuspended: _, ...rest } = user;
    return NextResponse.json({ token: signMobileToken({ id: user.id, email: user.email, role: user.role }), user: rest });
}
