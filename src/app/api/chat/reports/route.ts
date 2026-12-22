import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getAnySession } from '@/lib/auth-mobile';
import { getChannelAccess } from '@/lib/chatAccess';
import { createNotification } from '@/lib/notifications';
import { allow } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const REASONS = ['HARASSMENT', 'HATE', 'SEXUAL', 'THREAT', 'SPAM', 'OTHER'];
const REVIEWERS = ['DIRECTOR', 'ADMIN'];
const person = { select: { id: true, name: true, image: true, role: true } };

const caller = async () => {
    const u = (await getAnySession())?.user as any;
    return u ? { id: u.id as string, reviewer: REVIEWERS.includes((u.role || '').toUpperCase()) } : null;
};

// POST /api/chat/reports { messageId, reason } : anyone who can read a message can report it.
// The report keeps its own copy, so editing or deleting the message doesn't hide it.
export async function POST(req: Request) {
    const user = await getAnySession();
    const me = user?.user as any;
    if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { messageId, reason } = await req.json().catch(() => ({}));
    if (typeof messageId !== 'string' || !REASONS.includes(reason)) return NextResponse.json({ error: 'Choose a reason' }, { status: 400 });

    const message = await prisma.chatMessage.findUnique({ where: { id: messageId }, include: { channel: { select: { name: true, type: true } } } });
    if (!message || message.removedAt || !(await getChannelAccess(message.channelId, me.id, me.role)).canRead) return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    if (message.senderId === me.id) return NextResponse.json({ error: "You can't report your own message" }, { status: 400 });
    if (await prisma.chatReport.count({ where: { messageId, reporterId: me.id } })) return NextResponse.json({ success: true });
    if (!allow(`chat-report:${me.id}`, 20, 60 * 60_000)) return NextResponse.json({ error: 'Too many reports. Try again later.' }, { status: 429 });

    await prisma.chatReport.create({
        data: {
            messageId, reporterId: me.id, senderId: message.senderId, reason,
            channelName: message.channel.type === 'DIRECT' ? null : message.channel.name,
            content: message.content, attachments: message.attachments ?? Prisma.JsonNull,
        },
    });
    // someone who was reported isn't told, even if they are a reviewer
    const reviewers = await prisma.user.findMany({ where: { role: { in: REVIEWERS }, isSuspended: false, id: { notIn: [message.senderId, me.id] } }, select: { id: true } });
    await Promise.all(reviewers.map(r => createNotification({ userId: r.id, title: 'A message was reported', message: 'Open it to review.', type: 'WARNING', link: '/admin/reports' })));
    return NextResponse.json({ success: true });
}

// GET /api/chat/reports : for Directors. Reports about yourself are left out.
export async function GET() {
    const me = await caller();
    if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!me.reviewer) return NextResponse.json({ error: 'Directors only' }, { status: 403 });
    const reports = await prisma.chatReport.findMany({
        where: { senderId: { not: me.id } },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        take: 200,
        include: { reporter: person, sender: person },
    });
    // OPEN first, whatever the other statuses are called
    reports.sort((a, b) => Number(b.status === 'OPEN') - Number(a.status === 'OPEN'));
    return NextResponse.json({ reports });
}

// PATCH /api/chat/reports { id, action: 'REMOVE' | 'DISMISS' }
export async function PATCH(req: Request) {
    const me = await caller();
    if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!me.reviewer) return NextResponse.json({ error: 'Directors only' }, { status: 403 });
    const { id, action } = await req.json().catch(() => ({}));
    if (typeof id !== 'string' || !['REMOVE', 'DISMISS'].includes(action)) return NextResponse.json({ error: 'Choose what to do' }, { status: 400 });
    const report = await prisma.chatReport.findUnique({ where: { id } });
    if (!report || report.senderId === me.id) return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    if (report.status !== 'OPEN') return NextResponse.json({ error: 'This report was already handled' }, { status: 409 });

    const handled = { handledById: me.id, handledAt: new Date() };
    if (action === 'REMOVE') {
        // hides the message from chat for everyone but keeps the record, and settles every open report about it
        await prisma.$transaction([
            prisma.chatReport.updateMany({ where: { status: 'OPEN', OR: [{ id }, ...(report.messageId ? [{ messageId: report.messageId }] : [])] }, data: { status: 'REMOVED', ...handled } }),
            ...(report.messageId ? [prisma.chatMessage.updateMany({ where: { id: report.messageId }, data: { removedAt: new Date() } })] : []),
        ]);
    } else {
        await prisma.chatReport.update({ where: { id }, data: { status: 'DISMISSED', ...handled } });
    }
    return NextResponse.json({ success: true });
}
