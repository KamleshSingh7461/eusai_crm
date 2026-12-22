import { randomBytes } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

// The account app store reviewers sign in with, and enough around it to try every screen. Run by scripts/demo.mjs,
// after the sample company in seed.ts. Safe to re-run: dates move forward and the password is set again.
if (!new URL(process.env.DATABASE_URL || 'x://x/').pathname.endsWith('_demo')) {
    console.error('✖ demo-reviewer only runs on the demo database.')
    process.exit(1)
}
const prisma = new PrismaClient()
const day = 864e5
const at = (days: number, hour = 12) => { const d = new Date(Date.now() + days * day); d.setUTCHours(hour, 0, 0, 0); return d }

async function main() {
    const email = process.env.DEMO_EMAIL!
    const password = await bcrypt.hash(process.env.DEMO_PASSWORD!, 10)
    const who = (e: string) => prisma.user.findUniqueOrThrow({ where: { email: `${e}@eusaiteam.com` }, select: { id: true } })
    const [director, lead, employee, intern, priya] = await Promise.all(['admin', 'teamlead', 'employee', 'intern', 'priya.sharma'].map(who))
    const company = await prisma.company.findUniqueOrThrow({ where: { code: 'EUSAI' } })
    const space = await prisma.space.findFirstOrThrow({ where: { name: 'Partnerships' } })
    // the developer sample data has working names; give reviewers a finished-looking workspace
    await prisma.project.updateMany({ where: { name: 'Demo: Mumbai University Partnership' }, data: { name: 'Mumbai University Partnership' } })
    await prisma.project.updateMany({ where: { name: 'Local Development Initiative' }, data: { name: 'Campus Outreach Programme' } })
    await prisma.project.updateMany({ data: { description: 'Partner universities, merchandise and campus events.' } })
    await prisma.space.updateMany({ where: { name: 'Sample Department' }, data: { name: 'Operations', description: 'Operations team at EUSAI.' } })
    await prisma.milestone.updateMany({ where: { title: 'Initial local DB Setup Complete' }, data: { title: 'Outreach plan approved', description: 'Agree the plan with every partner.' } })
    await prisma.task.updateMany({ where: { title: 'Verify Project Backlog Display' }, data: { title: 'Review the outreach list' } })
    await prisma.task.updateMany({ where: { description: 'Demo task.' }, data: { description: null } })
    for (const [handle, name] of [['admin', 'Meera Joshi'], ['management', 'Sanjay Gupta'], ['manager', 'Karan Malhotra'], ['teamlead', 'Divya Menon'], ['employee', 'Amit Kulkarni'], ['intern', 'Sara Khan']]) {
        await prisma.user.updateMany({ where: { email: `${handle}@eusaiteam.com` }, data: { name } })
    }
    const projects = await prisma.project.findMany({ where: { name: 'Mumbai University Partnership' } })
    await prisma.project.updateMany({ data: { endDate: at(120) } })

    const job = { role: 'MANAGER', isSuspended: false, companyId: company.id, designation: 'Partnerships manager', employmentStatus: 'ACTIVE' }
    const me = await prisma.user.upsert({
        where: { email },
        update: { ...job, password },
        create: { email, name: 'App Reviewer', password, ...job, employeeCode: 'EUSAI-2024-9001', dateOfJoining: new Date('2024-04-01'), department: space.name },
    })
    await prisma.user.update({
        where: { id: me.id },
        data: {
            reportingManagers: { set: [{ id: director.id }] },
            reportingSubordinates: { set: [lead, employee, intern, priya] },
            memberSpaces: { connect: { id: space.id } },
            managedProjects: { connect: projects.map(p => ({ id: p.id })) },
        },
    })

    const tasks: [string, string, string, number, number][] = [
        ['demo-task-1', 'Send revised proposal', 'TODO', 3, 1],
        ['demo-task-2', 'Prepare merchandise catalogue', 'IN_PROGRESS', 2, 3],
        ['demo-task-3', 'Schedule campus visit', 'TODO', 1, 6],
        ['demo-task-4', 'Update partner contact sheet', 'DONE', 1, -1],
    ]
    for (const [id, title, status, priority, due] of tasks) {
        const data = { title, status, priority, deadline: at(due), userId: me.id, projectId: projects[0].id }
        await prisma.task.upsert({ where: { id }, update: data, create: { id, ...data } })
    }
    const milestone = { title: 'Partner agreement signed', status: 'IN_PROGRESS', progress: 60, targetDate: at(14), owner: me.id, projectId: projects[0].id, spaceId: space.id }
    await prisma.milestone.upsert({ where: { id: 'demo-milestone-1' }, update: milestone, create: { id: 'demo-milestone-1', category: 'MOU', priority: 'HIGH', ...milestone } })

    // one meeting a day for a month, so Home shows a next meeting whenever the review happens
    for (let i = 0; i < 30; i++) {
        const id = `demo-meeting-${i}`
        const data = { startTime: at(i, 17), endTime: new Date(at(i, 17).getTime() + 30 * 60e3) }
        await prisma.meeting.upsert({
            where: { id }, update: data,
            create: { id, title: 'Partnerships check-in', location: 'Online', meetingLink: 'https://meet.google.com/new', organizerId: me.id, attendees: { connect: [lead, employee] }, ...data },
        })
    }

    const chats: { id: string; name: string | null; type: string; spaceId?: string; members: { id: string }[]; messages: [string, string][] }[] = [
        { id: 'demo-chat-direct', name: null, type: 'DIRECT', members: [me, employee], messages: [[employee.id, 'Hi! The campus visit is confirmed for next week.'], [me.id, 'Great, thank you. Please add it to the project.'], [employee.id, 'Done. I also uploaded the draft agenda.']] },
        { id: 'demo-chat-team', name: space.name, type: 'PUBLIC', spaceId: space.id, members: [me, lead, employee, intern, priya], messages: [[lead.id, 'Good morning everyone. Please update your tasks before the check-in.'], [priya.id, 'The proposal is ready for review.'], [me.id, 'Thanks, I will look at it today.']] },
        { id: 'demo-chat-news', name: 'Global Announcements', type: 'PUBLIC', members: [me, director, lead, employee, intern, priya], messages: [[director.id, 'Welcome to EUSAI Hub. Post company news here.']] },
    ]
    for (const c of chats) {
        await prisma.chatChannel.upsert({
            where: { id: c.id }, update: {},
            create: { id: c.id, name: c.name, type: c.type, spaceId: c.spaceId, members: { connect: c.members.map(m => ({ id: m.id })) } },
        })
        for (const [i, [senderId, content]] of c.messages.entries()) {
            const id = `${c.id}-${i}`
            await prisma.chatMessage.upsert({ where: { id }, update: {}, create: { id, senderId, content, channelId: c.id, createdAt: new Date(Date.now() - (c.messages.length - i) * 9 * 60e3) } })
        }
    }

    const validUntil = at(700)
    await prisma.idCard.upsert({
        where: { cardNumber: 'DEMO-0001' }, update: { validUntil },
        create: { cardNumber: 'DEMO-0001', token: randomBytes(24).toString('base64url'), userId: me.id, companyId: company.id, employeeCode: me.employeeCode!, name: me.name!, designation: job.designation, validUntil, issuedById: director.id },
    })
    if (!await prisma.notification.count({ where: { userId: me.id } })) {
        await prisma.notification.create({ data: { userId: me.id, title: 'New task assigned', message: 'Send revised proposal', link: '/tasks' } })
    }
    console.log('✅ Reviewer account ready')
}

main().then(() => prisma.$disconnect()).catch(async e => { console.error(e); await prisma.$disconnect(); process.exit(1) })
