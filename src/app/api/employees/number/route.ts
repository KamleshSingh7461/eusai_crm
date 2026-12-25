import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { canManageCompany, currentUser, dayString, formatEmployeeCode, staffAccess } from '@/lib/companies';

// Numbers a company's staff by seniority: everyone without an employee ID gets the next numbers in
// joining-date order. IDs already issued are never changed.

const personSelect = { id: true, name: true, email: true, designation: true, dateOfJoining: true, createdAt: true } as const;

/** People in this company without an ID, split into those who can be numbered (in order) and those who can't yet. */
async function waiting(db: Prisma.TransactionClient, companyId: string) {
    const people = await db.user.findMany({
        where: { companyId, employeeCode: null, employmentStatus: { not: 'EXITED' } },
        select: personSelect,
    });
    const ready = people
        .filter(p => p.dateOfJoining && p.designation)
        // same joining date: whoever was added to the CRM first, then by id so the order never varies
        .sort((a, b) => a.dateOfJoining!.getTime() - b.dateOfJoining!.getTime()
            || a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id));
    const incomplete = people
        .filter(p => !p.dateOfJoining || !p.designation)
        .sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email));
    return { ready, incomplete };
}

async function authorize(companyId: string) {
    const user = await currentUser();
    if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
    if (!companyId) return { error: NextResponse.json({ error: 'Choose a company.' }, { status: 400 }) };
    if (!canManageCompany(await staffAccess(user), companyId)) {
        return { error: NextResponse.json({ error: "You don't manage this company." }, { status: 403 }) };
    }
    const company = await prisma.company.findUnique({
        where: { id: companyId },
        select: { id: true, code: true, legalName: true, isActive: true, nextEmployeeNumber: true },
    });
    if (!company) return { error: NextResponse.json({ error: 'Company not found' }, { status: 404 }) };
    return { company };
}

/** GET /api/employees/number?companyId= : what numbering would do, without changing anything. */
export async function GET(req: Request) {
    const { company, error } = await authorize(new URL(req.url).searchParams.get('companyId') || '');
    if (error) return error;
    const { ready, incomplete } = await waiting(prisma, company.id);
    return NextResponse.json({
        company: { id: company.id, code: company.code, legalName: company.legalName, isActive: company.isActive },
        alreadyIssued: company.nextEmployeeNumber - 1,
        ready: ready.map((p, i) => ({
            id: p.id, name: p.name || p.email, dateOfJoining: dayString(p.dateOfJoining),
            employeeCode: formatEmployeeCode(company.code, p.dateOfJoining!.getUTCFullYear(), company.nextEmployeeNumber + i),
        })),
        incomplete: incomplete.map(p => ({
            id: p.id, name: p.name || p.email,
            missing: [!p.designation && 'designation', !p.dateOfJoining && 'joining date'].filter(Boolean),
        })),
    });
}

/**
 * POST /api/employees/number  { companyId, expected: [{ id, employeeCode }] }
 * Issues the IDs shown in the preview. `expected` is that preview: if anyone was added, edited or numbered
 * since, nothing is issued and the preview has to be looked at again, because IDs can't be changed later.
 */
export async function POST(req: Request) {
    const body = await req.json().catch(() => null);
    const { company, error } = await authorize(typeof body?.companyId === 'string' ? body.companyId : '');
    if (error) return error;
    if (!company.isActive) return NextResponse.json({ error: "This company is inactive, so new IDs can't be issued." }, { status: 400 });
    const expected: { id: string; employeeCode: string }[] = Array.isArray(body.expected) ? body.expected : [];
    if (!expected.length) return NextResponse.json({ error: 'There is nobody to number.' }, { status: 400 });

    const issued = await prisma.$transaction(async tx => {
        // lock the company row first: single saves take the same lock, so numbers can't clash
        await tx.$queryRaw`SELECT id FROM "Company" WHERE id = ${company.id} FOR UPDATE`;
        const { code, nextEmployeeNumber: first } = await tx.company.findUniqueOrThrow({
            where: { id: company.id }, select: { code: true, nextEmployeeNumber: true },
        });
        const { ready } = await waiting(tx, company.id);
        const plan = ready.map((p, i) => ({ id: p.id, employeeCode: formatEmployeeCode(code, p.dateOfJoining!.getUTCFullYear(), first + i) }));
        const same = plan.length === expected.length && plan.every((p, i) => p.id === expected[i]?.id && p.employeeCode === expected[i]?.employeeCode);
        if (!same) return null;
        for (const p of plan) await tx.user.update({ where: { id: p.id }, data: { employeeCode: p.employeeCode } });
        await tx.company.update({ where: { id: company.id }, data: { nextEmployeeNumber: first + plan.length } });
        return plan.length;
    }, { timeout: 60_000, maxWait: 10_000 });

    if (issued === null) {
        return NextResponse.json({ error: 'Someone was added or changed since this list was loaded. Check the updated list and confirm again.', stale: true }, { status: 409 });
    }
    return NextResponse.json({ issued });
}
