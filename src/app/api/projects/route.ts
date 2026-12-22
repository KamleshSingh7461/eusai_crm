import { getAnySession } from '@/lib/auth-mobile';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AutomationService } from '@/services/AutomationService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    // Only Directors and Managers create projects (the same people the New project menu is shown to).
    const session = await getAnySession();
    const creator = session?.user as any;
    if (!creator?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!['DIRECTOR', 'MANAGER', 'ADMIN'].includes(String(creator.role || '').toUpperCase())) {
        return NextResponse.json({ error: 'Only Directors and Managers can create projects.' }, { status: 403 });
    }
    try {
        const data = await request.json();

        // 1. Create project in Relational DB (PostgreSQL)
        const project = await prisma.project.create({
            data: {
                name: data.name,
                description: data.description,
                startDate: new Date(data.startDate),
                endDate: new Date(data.endDate),
                status: 'INITIATION',
                spaceId: data.spaceId || null,
                managers: data.managerId ? {
                    connect: { id: data.managerId }
                } : data.managerIds ? {
                    connect: data.managerIds.map((id: string) => ({ id }))
                } : undefined
            }
        });

        // 2. Log activity in Relational DB (PostgreSQL -> SQLite)
        await prisma.activity.create({
            data: {
                projectId: project.id,
                userId: creator.id,
                action: 'PROJECT_INITIATED',
                metadata: JSON.stringify({
                    managerAssigned: data.managerName
                })
            }
        });

        // 3. Trigger Automation Workflows
        await AutomationService.trigger('PROJECT_CREATED', project);

        return NextResponse.json(project, { status: 201 });
    } catch (error: any) {
        console.error('Project creation API error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function GET(request: Request) {
    const session = await getAnySession();
    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { role, id: userId } = session.user as any;
    let whereClause: any = {};

    try {
        if (role === 'DIRECTOR' || role === 'MANAGEMENT') {
            // Directors and Management see all projects across the organization
            whereClause = {};
        } else if (role === 'MANAGER') {
            // Managers see projects they manage, projects in spaces they manage/belong to, or where their team works
            const userWithTeam = await prisma.user.findUnique({
                where: { id: userId },
                include: { reportingSubordinates: true }
            }) as any;

            const teamIds = userWithTeam?.reportingSubordinates?.map((s: any) => s.id) || [];
            const allTeamIds = [userId, ...teamIds];

            whereClause = {
                OR: [
                    { managers: { some: { id: userId } } },           // Explicit project manager
                    { space: { managerId: userId } },                  // Space manager
                    { space: { members: { some: { id: userId } } } },   // Space member
                    { tasks: { some: { userId: { in: allTeamIds } } } },
                    { milestones: { some: { owner: { in: allTeamIds } } } },
                    { dailyReports: { some: { userId: { in: allTeamIds } } } }
                ]
            };
        } else if (role === 'TEAM_LEADER') {
            const userWithTeam = await prisma.user.findUnique({
                where: { id: userId },
                include: { reportingSubordinates: true }
            }) as any;

            const teamIds = userWithTeam?.reportingSubordinates?.map((s: any) => s.id) || [];
            const allTeamIds = [userId, ...teamIds];

            whereClause = {
                OR: [
                    { space: { members: { some: { id: userId } } } },
                    { tasks: { some: { userId: { in: allTeamIds } } } },
                    { milestones: { some: { owner: { in: allTeamIds } } } },
                    { dailyReports: { some: { userId: { in: allTeamIds } } } }
                ]
            };
        } else {
            // EMPLOYEE / INTERN
            whereClause = {
                OR: [
                    { space: { members: { some: { id: userId } } } },
                    { tasks: { some: { userId: userId } } },
                    { milestones: { some: { owner: userId } } },
                    { dailyReports: { some: { userId: userId } } }
                ]
            };
        }

        const projects = await (prisma as any).project.findMany({
            where: whereClause,
            include: {
                tasks: {
                    select: { status: true, deadline: true }
                },
                milestones: {
                    select: { status: true, progress: true }
                },
                space: {
                    select: { id: true, name: true, color: true }
                },
                managers: {
                    where: { isSuspended: false },
                    select: { id: true, name: true, image: true }
                },
                expenses: {
                    where: { status: 'APPROVED' },
                    select: { amount: true }
                },
                _count: {
                    select: { tasks: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        const projectsWithStats = projects.map((project: any) => {
            // Task Stats
            const totalTasks = project.tasks.length;
            const completedTasks = project.tasks.filter((t: any) => t.status === 'DONE').length;
            const overdueTasks = project.tasks.filter((t: any) => t.status !== 'DONE' && new Date(t.deadline) < new Date()).length;

            // Milestone Stats
            const totalMilestones = project.milestones.length;
            const completedMilestones = project.milestones.filter((m: any) => m.status === 'COMPLETED').length;

            // Financial Stats
            const approvedExpenses = project.expenses.reduce((sum: number, e: any) => sum + Number(e.amount), 0);

            // Calculated Progress
            // Weight: Milestones (70%), Tasks (30%)
            let progress = 0;
            if (totalMilestones > 0 && totalTasks > 0) {
                const milestoneProgress = (completedMilestones / totalMilestones) * 70;
                const taskProgress = (completedTasks / totalTasks) * 30;
                progress = Math.round(milestoneProgress + taskProgress);
            } else if (totalMilestones > 0) {
                progress = Math.round((completedMilestones / totalMilestones) * 100);
            } else if (totalTasks > 0) {
                progress = Math.round((completedTasks / totalTasks) * 100);
            }

            return {
                ...project,
                stats: {
                    tasks: { total: totalTasks, completed: completedTasks, overdue: overdueTasks },
                    milestones: { total: totalMilestones, completed: completedMilestones },
                    financial: { spent: approvedExpenses },
                    progress: progress
                }
            };
        });

        return NextResponse.json(projectsWithStats);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
export async function DELETE(request: Request) {
    const session = await getAnySession();
    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { role, id: userId } = session.user as any;
    // Directors have full access. Managers can delete ONLY their own projects.
    if (role !== 'DIRECTOR' && role !== 'MANAGER') {
        return NextResponse.json({ error: 'Forbidden: Only Directors and Project Managers can decommission projects' }, { status: 403 });
    }

    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Project ID required' }, { status: 400 });
        }

        // Check ownership if not Director
        if (role === 'MANAGER') {
            const project = await prisma.project.findUnique({
                where: { id },
                include: { managers: { select: { id: true } } }
            });

            const isManager = project?.managers.some((m: any) => m.id === userId);

            if (!project || !isManager) {
                return NextResponse.json({ error: 'Forbidden: You can only delete projects you manage' }, { status: 403 });
            }
        }

        await prisma.project.delete({
            where: { id }
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('Project deletion error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
