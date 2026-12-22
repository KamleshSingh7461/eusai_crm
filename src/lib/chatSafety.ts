import prisma from '@/lib/prisma';
import { isAnnouncementChannel } from '@/lib/chatAccess';

// Blocking in chat (web and mobile):
//  - Direct messages: neither person can send to the other. What was already sent stays readable.
//  - Groups and departments: the person who blocked no longer sees the other's messages or gets alerts for them.
//  - Announcements are work notices, so they always reach everyone.

type Channel = { type: string; name?: string | null } | null;

/** People whose messages are hidden from this person in this channel. */
export async function hiddenSenders(channel: Channel, userId: string): Promise<string[]> {
    if (!channel || channel.type === 'DIRECT' || isAnnouncementChannel(channel.name)) return [];
    return blockedBy(userId);
}

/** Ids of the people this person has blocked. */
export async function blockedBy(userId: string): Promise<string[]> {
    const rows = await prisma.chatBlock.findMany({ where: { blockerId: userId }, select: { blockedId: true } });
    return rows.map(r => r.blockedId);
}

/** Ids of the people who have blocked this person, and so shouldn't be alerted about what they write. */
export async function blockersOf(userId: string): Promise<Set<string>> {
    const rows = await prisma.chatBlock.findMany({ where: { blockedId: userId }, select: { blockerId: true } });
    return new Set(rows.map(r => r.blockerId));
}

/** True when either person in a direct conversation has blocked the other. */
export async function directIsBlocked(channelId: string, userId: string): Promise<boolean> {
    const channel = await prisma.chatChannel.findUnique({ where: { id: channelId }, select: { type: true, members: { select: { id: true } } } });
    if (channel?.type !== 'DIRECT') return false;
    const others = channel.members.map(m => m.id).filter(id => id !== userId);
    return (await prisma.chatBlock.count({
        where: { OR: [{ blockerId: userId, blockedId: { in: others } }, { blockedId: userId, blockerId: { in: others } }] },
    })) > 0;
}
