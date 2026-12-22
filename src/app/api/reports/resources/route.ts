import { getAnySession } from '@/lib/auth-mobile';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getSubordinateIds } from '@/lib/hierarchy';

export async function GET(request: NextRequest) {
    const session = await getAnySession();
    if (!session || !session.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const currentUserId = (session.user as any).id;

    if (!['DIRECTOR', 'MANAGEMENT', 'MANAGER', 'TEAM_LEADER'].includes(userRole)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    try {
        // Management sees the whole organisation, read-only, like a Director
        const targetUserIds = await getSubordinateIds(currentUserId, userRole === 'MANAGEMENT' ? 'DIRECTOR' : userRole);

        // Fetch Users with Task counts (active users only)
        const users = await prisma.user.findMany({
            where: {
                role: { in: ['MANAGER', 'TEAM_LEADER', 'EMPLOYEE', 'INTERN'] }, // Exclude Directors from workload
                isSuspended: false,
                ...(targetUserIds ? { id: { in: targetUserIds } } : {})
            },
            include: {
                _count: {
                    select: {
                        tasks: { where: { status: { not: 'DONE' } } },
                        dailyReports: true
                    }
                },
                tasks: {
                    where: { status: { not: 'DONE' } },
                    select: {
                        id: true,
                        priority: true,
                        deadline: true
                    }
                }
            }
        });

        const workload = users.map(u => {
            const activeTasks = u._count.tasks;
            const highPriority = u.tasks.filter((t: any) => t.priority === 3).length;
            const overdue = u.tasks.filter((t: any) => new Date(t.deadline) < new Date()).length;

            // Simple capacity metric (arbitrary max of 10 tasks)
            const utilization = Math.min((activeTasks / 10) * 100, 100);

            return {
                id: u.id,
                name: u.name,
                role: u.role,
                image: u.image,
                metrics: {
                    activeTasks,
                    highPriority,
                    overdue,
                    utilization
                }
            };
        });

        // Aggregates
        const totalActiveTasks = workload.reduce((acc, curr) => acc + curr.metrics.activeTasks, 0);
        const totalOverdue = workload.reduce((acc, curr) => acc + curr.metrics.overdue, 0);
        const avgUtilization = Math.round(workload.reduce((acc, curr) => acc + curr.metrics.utilization, 0) / (workload.length || 1));

        return NextResponse.json({
            stats: {
                totalActiveTasks,
                totalOverdue,
                avgUtilization
            },
            team: workload.sort((a, b) => b.metrics.utilization - a.metrics.utilization)
        });

    } catch (error) {
        console.error('Failed to fetch resource report:', error);
        return NextResponse.json({ error: 'Failed' }, { status: 500 });
    }
}
