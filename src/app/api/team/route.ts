import { getAnySession } from '@/lib/auth-mobile';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { safeUser } from '@/lib/safeUser';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sendEmail } from '@/lib/email';
import { allowedSignInDomains } from '@/lib/companyDomains';

// GET /api/team - Fetch all users with hierarchy info
export async function GET(request: NextRequest) {
    const session = await getAnySession();
    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const startRole = (session.user as any).role;

    if (!['DIRECTOR', 'MANAGEMENT', 'MANAGER', 'TEAM_LEADER'].includes(startRole)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    try {
        const { searchParams } = new URL(request.url);
        const includeSuspended = searchParams.get('includeSuspended') === 'true';

        let whereClause: any = {};
        if (!includeSuspended) {
            whereClause.isSuspended = false;
        }

        if (startRole === 'TEAM_LEADER') {
            whereClause.reportingManagers = { some: { id: userId } };
            if (!includeSuspended) {
                whereClause.isSuspended = false;
            }
        } else if (startRole === 'MANAGER') {
            // Manager sees users who are members of their managed spaces OR their direct reports
            const managedSpaces = await prisma.space.findMany({
                where: { managerId: userId },
                include: { members: { select: { id: true } } }
            });
            const spaceMemberIds = managedSpaces.flatMap((s: any) => s.members.map((m: any) => m.id));
            const roleFilter = {
                OR: [
                    { reportingManagers: { some: { id: userId } } },
                    { memberSpaces: { some: { managerId: userId } } },
                    ...(spaceMemberIds.length > 0 ? [{ id: { in: spaceMemberIds } }] : [])
                ]
            };

            if (!includeSuspended) {
                whereClause = {
                    AND: [
                        { isSuspended: false },
                        roleFilter
                    ]
                };
            } else {
                whereClause = roleFilter;
            }
        }
        // DIRECTOR / MANAGEMENT: See all (or only active if includeSuspended is not true)

        const users = await (prisma as any).user.findMany({
            where: whereClause,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                department: true,
                image: true,
                isSuspended: true,
                createdAt: true,
                company: { select: { code: true, legalName: true, brandColor: true } },
                memberSpaces: {
                    select: {
                        id: true,
                        name: true,
                        color: true
                    }
                },
                reportingManagers: {
                    select: { id: true, name: true }
                },
                reportingSubordinates: {
                    select: { id: true, name: true, role: true }
                },
                weeklyReports: {
                    select: { performanceScore: true, createdAt: true },
                    orderBy: { weekStartDate: 'desc' },
                    take: 4
                },
                _count: {
                    select: { tasks: true, milestones: true }
                }
            },
            orderBy: { role: 'asc' }
        });

        // Calculate rankings and scores
        const usersWithPerformance = users.map((user: any) => {
            const reports = user.weeklyReports || [];
            const scores = reports
                .filter((r: any) => r.performanceScore !== null)
                .map((r: any) => r.performanceScore);

            const avgScore = scores.length > 0
                ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length)
                : 0;

            let trend: 'UP' | 'DOWN' | 'NEUTRAL' = 'NEUTRAL';
            if (scores.length >= 2) {
                if (scores[0] > scores[1]) trend = 'UP';
                else if (scores[0] < scores[1]) trend = 'DOWN';
            }

            return {
                ...user,
                performanceScore: avgScore,
                performanceTrend: trend,
                activeTasks: user._count.tasks,
                weeklyReports: undefined
            };
        });

        const sortedUsers = [...usersWithPerformance].sort((a: any, b: any) => b.performanceScore - a.performanceScore);

        const finalUsers = usersWithPerformance.map((user: any) => {
            const rank = sortedUsers.findIndex((u: any) => u.id === user.id) + 1;
            return { ...user, rank: user.performanceScore > 0 ? rank : null };
        });

        // Department/Space Breakdown
        let departments: any = {};
        if (['DIRECTOR', 'MANAGEMENT', 'MANAGER'].includes(startRole)) {
            finalUsers.forEach((u: any) => {
                const spaces = u.memberSpaces?.length > 0
                    ? u.memberSpaces.map((s: any) => s.name)
                    : [u.department || 'Unassigned'];
                spaces.forEach((dept: string) => {
                    departments[dept] = (departments[dept] || 0) + 1;
                });
            });
        }

        return NextResponse.json({
            users: finalUsers,
            meta: {
                departments,
                totalTasks: finalUsers.reduce((acc: number, u: any) => acc + u.activeTasks, 0),
                avgEfficiency: Math.round(finalUsers.reduce((acc: number, u: any) => acc + u.performanceScore, 0) / (finalUsers.length || 1))
            }
        });
    } catch (error) {
        console.error('Failed to fetch team:', error);
        return NextResponse.json({ error: 'Failed to fetch team' }, { status: 500 });
    }
}

// POST /api/team - Invite/Create User
export async function POST(request: NextRequest) {
    const session = await getAnySession();

    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const currentUserId = (session.user as any).id;

    if (!['DIRECTOR', 'MANAGER'].includes(userRole)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    try {
        const body = await request.json();
        const { email, name, role, managerId, spaceIds = [] } = body;

        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }

        const normalizedEmail = email.toLowerCase();

        // Enforce Allowed Domains for Invites
        const inviteDomain = normalizedEmail.split('@')[1] || '';
        const isAllowedDomain = (await allowedSignInDomains()).includes(inviteDomain);

        if (!isAllowedDomain) {
            return NextResponse.json({
                error: 'Unauthorized Domain',
                message: 'You can only invite users from approved domains.'
            }, { status: 403 });
        }

        // Managers can only assign to their own managed spaces
        let validatedSpaceIds = spaceIds;
        if (userRole === 'MANAGER' && spaceIds.length > 0) {
            const managedSpaces = await prisma.space.findMany({
                where: { managerId: currentUserId },
                select: { id: true }
            });
            const managedSpaceIdSet = new Set(managedSpaces.map((s: any) => s.id));
            validatedSpaceIds = spaceIds.filter((id: string) => managedSpaceIdSet.has(id));
        }

        // Get space names for the department display field
        const spaces = validatedSpaceIds.length > 0
            ? await prisma.space.findMany({ where: { id: { in: validatedSpaceIds } }, select: { name: true } })
            : [];
        const departmentDisplay = (spaces as any[]).map((s: any) => s.name).join(', ') || null;

        // Check if user exists
        const existingUser = await (prisma as any).user.findUnique({ where: { email: normalizedEmail } });

        if (existingUser) {
            const isRoleChanging = role && role !== existingUser.role;

            if (isRoleChanging && userRole !== 'DIRECTOR') {
                return NextResponse.json({
                    error: 'Forbidden',
                    message: 'Only Directors can modify user roles.'
                }, { status: 403 });
            }

            const updatedUser = await (prisma as any).user.update({
                where: { email: normalizedEmail },
                data: {
                    role: isRoleChanging ? role : existingUser.role,
                    reportingManagers: managerId ? { set: [{ id: managerId }] }
                        : body.managerIds ? { set: body.managerIds.map((id: string) => ({ id })) }
                        : undefined,
                    memberSpaces: validatedSpaceIds.length > 0
                        ? { set: validatedSpaceIds.map((id: string) => ({ id })) }
                        : undefined,
                    department: departmentDisplay || existingUser.department,
                    name: body.name || existingUser.name
                }
            });
            return NextResponse.json(safeUser(updatedUser));
        }

        // Create new user (Invite)
        if (role && role !== 'EMPLOYEE' && userRole !== 'DIRECTOR') {
            return NextResponse.json({
                error: 'Forbidden',
                message: 'Only Directors can assign elevated roles during invitation.'
            }, { status: 403 });
        }

        const newUser = await (prisma as any).user.create({
            data: {
                email: normalizedEmail,
                name,
                role: role || 'EMPLOYEE',
                department: departmentDisplay,
                // the employing company follows the email domain; HR can change it on the Employee IDs page
                company: await (async () => {
                    const match = await prisma.company.findFirst({ where: { emailDomains: { has: inviteDomain }, isActive: true }, select: { id: true } });
                    return match ? { connect: { id: match.id } } : undefined;
                })(),
                reportingManagers: managerId ? { connect: { id: managerId } }
                    : body.managerIds ? { connect: body.managerIds.map((id: string) => ({ id })) }
                    : undefined,
                memberSpaces: validatedSpaceIds.length > 0
                    ? { connect: validatedSpaceIds.map((id: string) => ({ id })) }
                    : undefined,
            }
        });

        // Send invite email
        const loginUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`;
        const emailHtml = `
            <div style="font-family: monospace; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ccc;">
                <h2 style="color: #0052CC; border-bottom: 2px solid #0052CC; padding-bottom: 10px;">CLASSIFIED - INTERNAL USE ONLY</h2>
                <p>Hi ${name || 'there'},</p>
                <p>You now have access to the EUSAI workspace.</p>
                <p>Your role: <strong style="color: #36B37E;">[${role || 'EMPLOYEE'}]</strong>.</p>
                ${departmentDisplay ? `<p>Department: <strong>${departmentDisplay}</strong></p>` : ''}
                <div style="background-color: #f4f5f7; border: 1px solid #dfe1e6; padding: 15px; margin: 20px 0; border-radius: 4px;">
                    <p style="font-size: 12px; color: #5e6c84; font-weight: bold; margin-top: 0;">GETTING STARTED</p>
                    <ol style="font-size: 14px; margin-bottom: 0; padding-left: 20px;">
                        <li>Sign in using the link below.</li>
                        <li>Use your registered Google Workspace account.</li>
                        <li>Open tasks and milestones that need attention.</li>
                        <li>Daily reports are accepted between 5:00 PM and 11:59 PM IST.</li>
                    </ol>
                </div>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${loginUrl}" style="background-color: #0052CC; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-family: sans-serif; font-weight: bold; display: inline-block;">Sign in</a>
                </div>
                <div style="font-size: 11px; color: #7a869a; border-top: 1px solid #dfe1e6; padding-top: 15px;">
                    <p style="margin: 0;">Sent by EUSAI</p>
                </div>
            </div>
        `;

        await sendEmail({
            to: normalizedEmail,
            cc: body.ccEmails || [],
            subject: 'Your EUSAI workspace access is ready',
            html: emailHtml
        });

        return NextResponse.json(safeUser(newUser));
    } catch (error) {
        console.error('Failed to invite user:', error);
        return NextResponse.json({ error: 'Failed to invite user' }, { status: 500 });
    }
}

// PUT /api/team - Update User Hierarchy/Role/Spaces
export async function PUT(request: NextRequest) {
    const session = await getAnySession();

    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const currentUserId = (session.user as any).id;

    if (!['DIRECTOR', 'MANAGER'].includes(userRole)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    try {
        const body = await request.json();
        const { id, role, managerId, spaceIds = [], isSuspended } = body;

        // Names are official records: a Director may correct someone else's, nobody renames themselves
        let newName: string | undefined;
        if (typeof body.name === 'string') {
            const n = body.name.trim().replace(/\s+/g, ' ');
            const current = await prisma.user.findUnique({ where: { id }, select: { name: true } });
            if (current && n && n !== (current.name || '')) {
                if (id === currentUserId) return NextResponse.json({ error: "You can't change your own name. Ask another Director." }, { status: 403 });
                if (userRole !== 'DIRECTOR') return NextResponse.json({ error: 'Only a Director can change names.' }, { status: 403 });
                if (n.length < 2 || n.length > 80 || /[<>{}]/.test(n)) return NextResponse.json({ error: 'Enter a name between 2 and 80 characters.' }, { status: 400 });
                newName = n;
            }
        }

        const targetUser = await (prisma as any).user.findUnique({
            where: { id },
            select: { role: true }
        });

        if (!targetUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const isRoleChanging = role && role !== targetUser.role;
        if (isRoleChanging && userRole !== 'DIRECTOR') {
            return NextResponse.json({
                error: 'Forbidden',
                message: 'Only Directors can modify user roles.'
            }, { status: 403 });
        }

        // If user is being suspended, completely remove them from departments, projects, reporting lines, and unassign incomplete tasks
        if (isSuspended === true) {
            if (id === currentUserId) {
                return NextResponse.json({ error: 'You cannot suspend your own account' }, { status: 400 });
            }

            const updatedUser = await prisma.$transaction(async (tx) => {
                // 1. Remove from all managed spaces
                await tx.space.updateMany({
                    where: { managerId: id },
                    data: { managerId: null }
                });

                // 2. Unassign from all incomplete tasks
                await tx.task.updateMany({
                    where: { userId: id, status: { not: 'DONE' } },
                    data: { userId: null }
                });

                // 3. Terminate sessions, push tokens, and online status
                await tx.session.deleteMany({ where: { userId: id } });
                await tx.pushSubscription.deleteMany({ where: { userId: id } });
                await tx.fcmToken.deleteMany({ where: { userId: id } });

                // 4. Update user record: set suspended, strip spaces, managers, subordinates, managedProjects, and chat channels
                return await tx.user.update({
                    where: { id },
                    data: {
                        isSuspended: true,
                        isOnline: false,
                        department: null,
                        memberSpaces: { set: [] },
                        managedProjects: { set: [] },
                        reportingManagers: { set: [] },
                        reportingSubordinates: { set: [] },
                        chatChannels: { set: [] }
                    }
                });
            });

            return NextResponse.json(safeUser(updatedUser));
        }

        // Managers can only assign their own managed spaces
        let validatedSpaceIds = spaceIds;
        if (userRole === 'MANAGER' && spaceIds.length > 0) {
            const managedSpaces = await prisma.space.findMany({
                where: { managerId: currentUserId },
                select: { id: true }
            });
            const managedSpaceIdSet = new Set(managedSpaces.map((s: any) => s.id));
            validatedSpaceIds = spaceIds.filter((sid: string) => managedSpaceIdSet.has(sid));
        }

        // Get space names for department display
        const spaces = validatedSpaceIds.length > 0
            ? await prisma.space.findMany({ where: { id: { in: validatedSpaceIds } }, select: { name: true } })
            : [];
        const departmentDisplay = (spaces as any[]).map((s: any) => s.name).join(', ') || null;

        const updatedUser = await (prisma as any).user.update({
            where: { id },
            data: {
                ...(newName ? { name: newName } : {}),
                role: isRoleChanging ? role : targetUser.role,
                isSuspended: typeof isSuspended === 'boolean' ? isSuspended : undefined,
                reportingManagers: managerId ? { set: [{ id: managerId }] }
                    : body.managerIds ? { set: body.managerIds.map((mid: string) => ({ id: mid })) }
                    : undefined,
                memberSpaces: { set: validatedSpaceIds.map((sid: string) => ({ id: sid })) },
                ...(departmentDisplay !== null && { department: departmentDisplay }),
            }
        });

        return NextResponse.json(safeUser(updatedUser));
    } catch (error) {
        console.error('Failed to update user:', error);
        return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
    }
}

// DELETE /api/team - Permanently Delete User (Director only)
export async function DELETE(request: NextRequest) {
    const session = await getAnySession();
    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const currentUserId = (session.user as any).id;
    const userRole = (session.user as any).role;

    if (userRole !== 'DIRECTOR') {
        return NextResponse.json({ error: 'Forbidden', message: 'Only Directors can delete users.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
        return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    if (id === currentUserId) {
        return NextResponse.json({ error: 'Bad Request', message: 'You cannot delete your own account.' }, { status: 400 });
    }

    try {
        const targetUser = await prisma.user.findUnique({ where: { id } });
        if (!targetUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        await prisma.$transaction(async (tx) => {
            // Nullify references in Task, Issue, Space
            await tx.task.updateMany({ where: { userId: id }, data: { userId: null } });
            await tx.issue.updateMany({ where: { reporterId: id }, data: { reporterId: null } });
            await tx.issue.updateMany({ where: { assignedToId: id }, data: { assignedToId: null } });
            await tx.issue.updateMany({ where: { resolvedById: id }, data: { resolvedById: null } });
            await tx.space.updateMany({ where: { managerId: id }, data: { managerId: null } });
            
            // Delete user meetings
            await tx.meeting.deleteMany({ where: { organizerId: id } });
            
            // Reassign milestones owned by user to the Director
            await tx.milestone.updateMany({ where: { owner: id }, data: { owner: currentUserId } });

            // Delete direct user records
            await tx.dailyReport.deleteMany({ where: { userId: id } });
            await tx.weeklyReport.deleteMany({ where: { userId: id } });
            await tx.expense.deleteMany({ where: { userId: id } });
            await tx.comment.deleteMany({ where: { userId: id } });
            await tx.activity.deleteMany({ where: { userId: id } });
            await tx.chatMessage.deleteMany({ where: { senderId: id } });
            await tx.notification.deleteMany({ where: { userId: id } });
            await tx.pushSubscription.deleteMany({ where: { userId: id } });
            await tx.fcmToken.deleteMany({ where: { userId: id } });
            await tx.session.deleteMany({ where: { userId: id } });
            await tx.account.deleteMany({ where: { userId: id } });

            // Disconnect many-to-many relations
            await tx.user.update({
                where: { id },
                data: {
                    reportingManagers: { set: [] },
                    reportingSubordinates: { set: [] },
                    managedProjects: { set: [] },
                    managedSpaces: { set: [] },
                    memberSpaces: { set: [] },
                    chatChannels: { set: [] },
                    meetingAttendance: { set: [] }
                }
            });

            // Delete user
            await tx.user.delete({ where: { id } });
        });

        return NextResponse.json({ success: true, message: 'User permanently deleted' });
    } catch (error: any) {
        console.error('Failed to delete user:', error);
        return NextResponse.json({ error: error.message || 'Failed to delete user' }, { status: 500 });
    }
}
