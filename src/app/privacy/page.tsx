import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'EUSAI privacy policy' };

// Change this date only when the policy itself changes.
const UPDATED = '22 December 2026';

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="space-y-3"><h2 className="text-2xl font-semibold text-fg dark:text-white">{title}</h2>{children}</section>
);
const List = ({ items }: { items: [string, React.ReactNode][] }) => (
    <ul className="list-disc pl-6 space-y-2">{items.map(([name, text]) => <li key={name}><strong>{name}:</strong> {text}</li>)}</ul>
);

export default function PrivacyPolicyPage() {
    return (
        <div className="max-w-4xl mx-auto py-8 sm:py-12 px-6 lg:px-8 text-fg dark:text-gray-200">
            <h1 className="text-3xl sm:text-4xl font-semibold mb-4 text-fg dark:text-white">Privacy policy</h1>
            <p className="mb-8 text-sm text-zinc-400">Last updated: {UPDATED}</p>

            <div className="space-y-10 text-base leading-relaxed">
                <Part title="1. What this covers">
                    <p>This policy covers the EUSAI CRM website (crm.eusaiteam.com) and the EUSAI Hub mobile app. They are work tools for people who work with EUSAI and its group companies. Accounts are for people we authorise; the app has no public sign-up.</p>
                </Part>

                <Part title="2. Information we collect">
                    <List items={[
                        ['Your account', 'name, work email, profile picture, role, department, who you report to, and your password in protected (hashed) form if you set one.'],
                        ['Employment details', 'company, employee ID, designation, joining date, employment status, and the photo and details on your ID card.'],
                        ['Your work', 'projects, tasks, milestones, issues, comments, meetings, daily and weekly reports, and expenses, including amounts.'],
                        ['Messages and files', 'chat messages, reactions, and the photos and files you choose to attach. If you report a message, we keep a copy of it, who sent it and who reported it. We also store who you have blocked.'],
                        ['Google account', 'if you sign in with Google: your name, email, picture and, with your permission, read-only access to your Google Calendar.'],
                        ['Notifications', 'a device token, so we can send alerts to your phone or browser.'],
                        ['Activity and security', 'your last sign-in and a log of changes to projects. When someone checks an ID card on our verification page, we log the result, the browser type and a scrambled (hashed) form of the IP address.'],
                    ]} />
                    <p>The app does not collect your location or contacts, show ads, or track you across other apps and websites. It opens your photos and files only when you choose one to attach.</p>
                </Part>

                <Part title="3. How we use it">
                    <p>We use this information to sign you in, run projects and teams, deliver messages, reminders and alerts, handle reports and expenses, issue and verify ID cards, review reported messages, and keep the service secure. We do not sell it or use it for advertising.</p>
                    <p>What colleagues can see depends on their role. Managers and Directors can see the work and reports of the people they are responsible for. Direct messages are shown only to the people in them, unless one of those messages is reported, in which case a Director can read that message.</p>
                </Part>

                <Part title="4. EUSAI AI and Google Gemini">
                    <p>EUSAI AI answers questions using Google Gemini, a service run by Google. When it is used, we send Google the question, the recent messages in that AI conversation, your first name and role, and a summary of work data your role can see. For Directors and Management the summary can include colleagues&apos; names, whether they submitted a daily report, and the names of projects and departments.</p>
                    <p>In the mobile app, nothing is sent until you allow it, and you can turn it off at any time in your profile. We do not send your chat messages with colleagues or your Google Calendar to Gemini. Google handles what it receives under its own terms and privacy policy.</p>
                </Part>

                <Part title="5. Who else handles it">
                    <List items={[
                        ['Google', 'sign-in and Calendar (if you connect them), Gemini for EUSAI AI, and Firebase for delivering notifications.'],
                        ['Expo and Apple', 'delivering notifications to phones. A notification can contain a sender\'s name and the start of a message.'],
                        ['Hosting and email providers', 'storing the service\'s data and sending emails such as sign-in codes, on our behalf.'],
                    ]} />
                    <p>We may also share information where the law requires it. Anyone who scans the QR code on an ID card, or enters its number, sees whether the card is valid and the details shown for it.</p>
                </Part>

                <Part title="6. Google Calendar data">
                    <p>We ask for read-only access (calendar.readonly) and use it only to show your own events inside the CRM. We do not sell it, share it with advertisers or data brokers, or use it for AI. You can remove our access at any time at myaccount.google.com/permissions.</p>
                </Part>

                <Part title="7. How long we keep it">
                    <p>We keep your information while your account is active. Work records do not expire automatically; we keep them as long as they are needed to run the business or to meet legal, tax or employment duties. When someone leaves, their access is switched off and their device tokens are removed.</p>
                    <p>When an administrator deletes an account, its profile, messages, comments, reports and expenses are deleted with it. Shared records, such as projects the person worked on, can remain.</p>
                </Part>

                <Part title="8. Your choices">
                    <p>You can ask for a copy of your information, ask us to correct it, or ask us to delete it by emailing <a className="font-semibold underline" href="mailto:admin@eusaiteam.com">admin@eusaiteam.com</a> from your work address. We may need to keep some records where the law requires it, and we will tell you if so. You can turn off notifications in your phone&apos;s settings.</p>
                </Part>

                <Part title="9. Security">
                    <p>Data is encrypted while it travels between the app and our servers, passwords are stored only in hashed form, and access is limited by role. No system is perfectly secure, so please tell us straight away if you think your account has been misused.</p>
                </Part>

                <Part title="10. Contact">
                    <p>Questions about this policy: <a className="font-semibold underline" href="mailto:admin@eusaiteam.com">admin@eusaiteam.com</a>. For help using the app, see our <Link className="font-semibold underline" href="/support">support page</Link>.</p>
                </Part>
            </div>
        </div>
    );
}
