"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { timeAgo } from '@/components/dashboard/widgets';

interface Report {
    id: string; content: string; reason: string; status: string; channelName: string | null; createdAt: string;
    attachments: { name?: string; url: string }[] | null;
    sender: { name: string | null }; reporter: { name: string | null };
}

const REASONS: Record<string, string> = { HARASSMENT: 'Harassment or bullying', HATE: 'Hate or discrimination', SEXUAL: 'Sexual content', THREAT: 'Threat or violence', SPAM: 'Spam or scam', OTHER: 'Something else' };

export default function ReportedMessagesPage() {
    const [reports, setReports] = useState<Report[] | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState('');

    const load = useCallback(async () => {
        const res = await fetch('/api/chat/reports').catch(() => null);
        const data = await res?.json().catch(() => null);
        if (res?.ok) { setReports(data.reports); setError(''); } else { setReports([]); setError(data?.error || "Couldn't load the reports."); }
    }, []);
    useEffect(() => { load(); }, [load]);

    const act = async (id: string, action: 'REMOVE' | 'DISMISS') => {
        if (action === 'REMOVE' && !window.confirm("Remove this message from the chat for everyone? The report keeps a copy.")) return;
        setBusy(id);
        const res = await fetch('/api/chat/reports', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action }) }).catch(() => null);
        const data = await res?.json().catch(() => null);
        await load();
        if (!res?.ok) setError(data?.error || "Couldn't save that. Try again.");
        setBusy('');
    };

    return (
        <div className="space-y-6">
            <PageHeader title="Reported messages" description="Messages people have reported in chat. Reports about you are handled by another Director." />
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            {!reports ? <Skeleton className="h-32" /> : !reports.length && !error ? <EmptyState icon={ShieldCheck} title="Nothing has been reported" /> : reports.map(r => (
                <Card key={r.id} className="space-y-3 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-zinc-400"><span className="font-semibold text-white">{r.sender.name || 'Someone'}</span> in {r.channelName || 'a direct message'} · reported by {r.reporter.name || 'someone'} {timeAgo(r.createdAt)}</p>
                        <Badge>{r.status === 'OPEN' ? REASONS[r.reason] || r.reason : r.status === 'REMOVED' ? 'Message removed' : 'No action needed'}</Badge>
                    </div>
                    {r.content && <p className="whitespace-pre-wrap break-words text-[15px] text-zinc-200">{r.content.replace(/@\[([^\]]+)\]\(user:[^)]+\)/g, '@$1')}</p>}
                    {(r.attachments || []).map((a, i) => /^(https?:\/\/|\/)/.test(a.url || '') && <a key={i} href={a.url} target="_blank" rel="noopener noreferrer" className="block text-sm text-blue-400 underline">{a.name || 'Attachment'}</a>)}
                    {r.status === 'OPEN' && <div className="flex gap-2">
                        <Button variant="danger" disabled={busy === r.id} onClick={() => act(r.id, 'REMOVE')}>Remove message</Button>
                        <Button variant="secondary" disabled={busy === r.id} onClick={() => act(r.id, 'DISMISS')}>No action needed</Button>
                    </div>}
                </Card>
            ))}
        </div>
    );
}
