import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'EUSAI Hub support', description: 'Help with the EUSAI Hub app and the EUSAI CRM.' };

const EMAIL = <a className="font-semibold underline" href="mailto:admin@eusaiteam.com">admin@eusaiteam.com</a>;
const HELP: [string, React.ReactNode][] = [
    ['I need an account', <>Accounts are created by your EUSAI administrator. Ask them, or email {EMAIL} from your work address.</>],
    ["I can't sign in", <>If you use Google, choose <strong>Continue with Google</strong> and pick your work account. If you use a password, choose <strong>Forgot password?</strong> and enter your work email. We&apos;ll email you a code to set a new password. If no code arrives, check your spam folder, then email us.</>],
    ["I'm not getting notifications", <>Allow notifications for EUSAI in your phone&apos;s settings. In the app, open <strong>Profile</strong>, then <strong>Reminders and alerts</strong>, to choose what you&apos;re told about.</>],
    ['Someone sent me an abusive message', <>In the app, press and hold the message, then choose <strong>Report message</strong>. A Director reviews every report. You can block the person from the same menu. If the message is from a Director, or you&apos;d rather not use the app, email us.</>],
    ['Turn off EUSAI AI', <>In the app, open <strong>Profile</strong>, then <strong>EUSAI AI</strong>. It stays off until you allow it again.</>],
    ['Get a copy of my data, or have it deleted', <>Email {EMAIL} from your work address. Our <Link className="font-semibold underline" href="/privacy">privacy policy</Link> explains what is kept.</>],
];

export default function SupportPage() {
    return (
        <div className="max-w-4xl mx-auto py-8 sm:py-12 px-6 lg:px-8 text-fg dark:text-gray-200">
            <h1 className="text-3xl sm:text-4xl font-semibold mb-4 text-fg dark:text-white">EUSAI Hub support</h1>
            <p className="mb-10 text-base leading-relaxed">Help with the EUSAI Hub app and the EUSAI CRM. To reach a person, email {EMAIL}. Include your phone model and what you were doing when it went wrong.</p>
            <div className="space-y-8 text-base leading-relaxed">
                {HELP.map(([title, body]) => <section key={title}><h2 className="text-xl font-semibold mb-2 text-fg dark:text-white">{title}</h2><p>{body}</p></section>)}
            </div>
            <p className="mt-12 text-sm text-zinc-400"><Link className="underline" href="/privacy">Privacy policy</Link> · <Link className="underline" href="/terms">Terms</Link></p>
        </div>
    );
}
