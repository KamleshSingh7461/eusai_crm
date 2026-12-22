#!/usr/bin/env node
/**
 * The app store reviewers' demo: a second copy of the app with its own database (eusai_crm_demo).
 *
 *   npm run demo:setup   creates the database if needed, fills it with sample data, sets the reviewer's password.
 *                        Safe to re-run: it moves the sample dates forward and asks for a new password.
 *   npm run demo:start   runs the demo copy on 127.0.0.1:3001 (keep it running with pm2).
 *
 * The live database is only used to find the database server. Nothing in it is read or changed.
 */
import { spawnSync, spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import readline from "node:readline";

const DEMO_DB = "eusai_crm_demo";
const EMAIL = "reviewer@demo.eusaiteam.com";
const require = createRequire(import.meta.url);
const fail = (message) => { console.error(`RESULT: STOPPED - ${message}`); process.exit(1); };

for (const f of [".env.production", ".env", ".env.local"]) if (existsSync(f)) { process.loadEnvFile(f); if (process.env.DATABASE_URL) break; }
if (!process.env.DATABASE_URL || !process.env.NEXTAUTH_SECRET) fail("DATABASE_URL or NEXTAUTH_SECRET is missing");

const liveUrl = process.env.DATABASE_URL;
const url = new URL(liveUrl);
if (url.pathname === `/${DEMO_DB}`) fail("DATABASE_URL already points at the demo database");
url.pathname = `/${DEMO_DB}`;
url.searchParams.set("connection_limit", "5");

const env = {
    ...process.env,
    DATABASE_URL: url.href,
    // a different secret, so a demo token is worthless on the live site and the other way round
    NEXTAUTH_SECRET: createHmac("sha256", process.env.NEXTAUTH_SECRET).update("eusai-demo").digest("hex"),
    // the demo never emails, sends alerts to staff, signs in with Google or runs scheduled jobs
    SMTP_HOST: "", SMTP_USER: "", SMTP_PASS: "", SENDGRID_API_KEY: "", GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "",
    CRON_SECRET: "", FIREBASE_SERVICE_ACCOUNT: "", VAPID_PRIVATE_KEY: "", MONGODB_URI: "", SEED_DIRECTOR_EMAIL: "",
};
delete env.APP_ENV;

const run = (args, extra = {}) => {
    const r = spawnSync(process.execPath, args, { stdio: "inherit", env: { ...env, ...extra } });
    if (r.status !== 0) fail(`"${args.slice(-2).join(" ")}" did not finish`);
};

const askHidden = (question) => new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = () => {};
    process.stdout.write(question);
    rl.question("", (answer) => { rl.close(); process.stdout.write("\n"); resolve(answer.trim()); });
});

async function setup() {
    const password = process.env.DEMO_PASSWORD || await askHidden("Choose the reviewer password (12+ characters, hidden while you type): ");
    if (password.length < 12) fail("the password needs at least 12 characters");

    const { PrismaClient } = require("@prisma/client");
    const server = new PrismaClient({ datasources: { db: { url: liveUrl } } });
    const found = await server.$queryRaw`SELECT 1 FROM pg_database WHERE datname = ${DEMO_DB}`;
    if (!found.length) await server.$executeRawUnsafe(`CREATE DATABASE "${DEMO_DB}"`);
    await server.$disconnect();
    console.log(found.length ? "Demo database found" : "Demo database created");

    if (!process.env.DEMO_SKIP_MIGRATE) run([require.resolve("prisma/build/index.js"), "migrate", "deploy"]);
    const tsx = require.resolve("tsx/cli");
    // the sample company is only added once: demo-reviewer.ts gives it proper names afterwards
    const demo = new PrismaClient({ datasources: { db: { url: url.href } } });
    const seeded = await demo.user.findUnique({ where: { email: EMAIL }, select: { id: true } });
    await demo.$disconnect();
    if (!seeded) run([tsx, "prisma/seed.ts"], { APP_ENV: "staging", SEED_DEMO: "1" });
    run([tsx, "prisma/demo-reviewer.ts"], { DEMO_EMAIL: EMAIL, DEMO_PASSWORD: password });
    console.log(`RESULT: DEMO READY - sign in as ${EMAIL}`);
}

if (process.argv[2] === "setup") {
    setup().catch((e) => fail(String(e.message).split("\n").filter(Boolean).pop()));
} else if (process.argv[2] === "start") {
    const child = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", "3001"], { stdio: "inherit", env });
    for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => child.kill(s));
    child.on("exit", (code) => process.exit(code ?? 0));
} else {
    fail("use: node scripts/demo.mjs <setup|start>");
}
