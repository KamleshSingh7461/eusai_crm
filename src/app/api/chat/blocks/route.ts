import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAnySession } from '@/lib/auth-mobile';

export const dynamic = 'force-dynamic';

const caller = async () => ((await getAnySession())?.user as any)?.id as string | undefined;

// GET /api/chat/blocks : the people the caller has blocked. Nobody can see who has blocked them.
export async function GET() {
    const userId = await caller();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const rows = await prisma.chatBlock.findMany({
        where: { blockerId: userId },
        orderBy: { createdAt: 'desc' },
        select: { blocked: { select: { id: true, name: true, image: true, role: true } } },
    });
    return NextResponse.json({ blocked: rows.map(r => r.blocked) });
}

// POST /api/chat/blocks { userId }
export async function POST(req: Request) {
    const blockerId = await caller();
    if (!blockerId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { userId: blockedId } = await req.json().catch(() => ({}));
    if (typeof blockedId !== 'string' || !blockedId) return NextResponse.json({ error: 'Choose who to block' }, { status: 400 });
    if (blockedId === blockerId) return NextResponse.json({ error: "You can't block yourself" }, { status: 400 });
    if (!(await prisma.user.count({ where: { id: blockedId } }))) return NextResponse.json({ error: 'Person not found' }, { status: 404 });
    await prisma.chatBlock.upsert({
        where: { blockerId_blockedId: { blockerId, blockedId } },
        create: { blockerId, blockedId },
        update: {},
    });
    return NextResponse.json({ success: true });
}

// DELETE /api/chat/blocks { userId }
export async function DELETE(req: Request) {
    const blockerId = await caller();
    if (!blockerId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { userId: blockedId } = await req.json().catch(() => ({}));
    if (typeof blockedId !== 'string' || !blockedId) return NextResponse.json({ error: 'Choose who to unblock' }, { status: 400 });
    await prisma.chatBlock.deleteMany({ where: { blockerId, blockedId } });
    return NextResponse.json({ success: true });
}
