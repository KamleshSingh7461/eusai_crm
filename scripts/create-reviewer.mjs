// Creates (or resets) the demo account that Apple and Google app reviewers sign in with.
//
// Run it through scripts/env.mjs so it uses the right database:
//   node scripts/env.mjs production node scripts/create-reviewer.mjs
//   node scripts/env.mjs local node scripts/create-reviewer.mjs --dry-run
//
// Options:
//   --email <address>     default appreview@eusaiteam.com (must be a company domain for web sign-in)
//   --name <name>         default "App Review"
//   --channel <name>      chat channel to join; repeat for more. Default: every PUBLIC channel
//   --no-channels         don't join any chat channel
//   --dry-run             show what would change, change nothing
//
// The password is asked for on the terminal (hidden), or read from REVIEWER_PASSWORD.
// It is never taken from the command line, so it doesn't end up in shell history.
// Running it again for the same email resets the password and unsuspends the account.
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import readline from 'node:readline';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
    const i = args.indexOf(name);
    return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const email = opt('--email', 'appreview@eusaiteam.com').trim().toLowerCase();
const name = opt('--name', 'App Review');
const dryRun = args.includes('--dry-run');
const noChannels = args.includes('--no-channels');
const channelNames = args.flatMap((a, i) => (a === '--channel' && args[i + 1] ? [args[i + 1]] : []));

function askHidden(question) {
    return new Promise((resolve) => {
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
        rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s); };
        rl.question(question, (answer) => { rl.close(); process.stdout.write('\n'); resolve(answer); });
    });
}

async function getPassword() {
    if (process.env.REVIEWER_PASSWORD) return process.env.REVIEWER_PASSWORD;
    if (!process.stdin.isTTY) throw new Error('No terminal to ask on. Set REVIEWER_PASSWORD instead.');
    const first = await askHidden('Password for the reviewer account: ');
    const second = await askHidden('Type it again: ');
    if (first !== second) throw new Error("The passwords don't match.");
    return first;
}

const prisma = new PrismaClient();

async function main() {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error(`Not an email address: ${email}`);

    const domain = email.split('@')[1];
    const company = await prisma.company.findFirst({ where: { isActive: true, emailDomains: { has: domain } } });
    const existing = await prisma.user.findUnique({ where: { email } });

    const channels = noChannels
        ? []
        : await prisma.chatChannel.findMany({
            where: channelNames.length ? { name: { in: channelNames } } : { type: 'PUBLIC' },
            select: { id: true, name: true },
        });
    const missing = channelNames.filter((n) => !channels.some((c) => c.name === n));

    const host = (() => { try { return new URL(process.env.DATABASE_URL).hostname; } catch { return '?'; } })();
    console.log(`Database:  ${host}`);
    console.log(`Account:   ${email} (${existing ? 'exists, password will be reset' : 'new'})`);
    console.log(`Company:   ${company ? company.legalName : 'none matches this domain (web sign-in will refuse it; the mobile app still works)'}`);
    console.log(`Channels:  ${channels.length ? channels.map((c) => c.name || c.id).join(', ') : 'none'}`);
    if (missing.length) console.log(`Not found: ${missing.join(', ')}`);
    if (!noChannels && (missing.length || !channels.length)) {
        const all = await prisma.chatChannel.findMany({ where: { type: { not: 'DIRECT' } }, select: { name: true, type: true } });
        console.log(`Available: ${all.length ? all.map((c) => `${c.name} (${c.type})`).join(', ') : 'no group channels yet'}`);
    }

    if (dryRun) {
        console.log('\nDry run: nothing changed.');
        return;
    }

    const password = await getPassword();
    if (password.length < 10) throw new Error('Use at least 10 characters.');
    const hash = await bcrypt.hash(password, 12);

    const connect = channels.map((c) => ({ id: c.id }));
    const user = existing
        ? await prisma.user.update({
            where: { email },
            data: { password: hash, isSuspended: false, ...(connect.length && { chatChannels: { connect } }) },
        })
        : await prisma.user.create({
            data: {
                email,
                name,
                password: hash,
                role: 'EMPLOYEE',
                department: 'App Review',
                designation: 'App Store reviewer (demo)',
                employmentStatus: 'ACTIVE',
                ...(company && { companyId: company.id }),
                ...(connect.length && { chatChannels: { connect } }),
            },
        });

    console.log(`\nDone. ${user.email} can sign in with email and password (role ${user.role}).`);
    console.log('Put this email and the password in App Store Connect > App Review Information, and in Play Console > App access.');
}

main()
    .catch((e) => { console.error(`\n✖ ${e.message}`); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
