"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ListOrdered, Loader2 } from 'lucide-react';
import Modal, { ModalIcon } from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { FieldLabel, fieldClass } from '@/components/ui/Field';
import { useToast } from '@/context/ToastContext';
import type { CompanyLite } from '@/components/employees/EmploymentModal';

interface Preview {
    company: { id: string; code: string; legalName: string; isActive: boolean };
    alreadyIssued: number;
    ready: { id: string; name: string; dateOfJoining: string; employeeCode: string }[];
    incomplete: { id: string; name: string; missing: string[] }[];
}

const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

interface Props {
    open: boolean;
    companies: CompanyLite[];
    initialCompanyId?: string;
    onClose: () => void;
    onDone: () => void;
}

/** Gives everyone in a company who has no employee ID the next numbers, longest-serving first, after a preview. */
export default function NumberStaffModal({ open, companies, initialCompanyId, onClose, onDone }: Props) {
    const { showToast } = useToast();
    const active = companies.filter(c => c.isActive);
    const [companyId, setCompanyId] = useState('');
    const [data, setData] = useState<Preview | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) return;
        setError('');
        setCompanyId(active.some(c => c.id === initialCompanyId) ? initialCompanyId! : active.length === 1 ? active[0].id : '');
    }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

    const load = useCallback(async (id: string) => {
        setData(null);
        setConfirmed(false);
        if (!id) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/employees/number?companyId=${encodeURIComponent(id)}`);
            const d = await res.json().catch(() => ({}));
            if (res.ok) setData(d); else setError(d.error || "Couldn't load this company's staff.");
        } catch {
            setError("Couldn't reach the server. Check your connection and try again.");
        } finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => { if (open) load(companyId); }, [open, companyId, load]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!data?.ready.length) return;
        setSaving(true);
        setError('');
        try {
            const res = await fetch('/api/employees/number', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ companyId, expected: data.ready.map(p => ({ id: p.id, employeeCode: p.employeeCode })) }),
            });
            const d = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(d.error || "Couldn't issue the IDs. Nothing was changed.");
                if (d.stale) await load(companyId);
                return;
            }
            showToast(`${d.issued} employee ${d.issued === 1 ? 'ID' : 'IDs'} issued for ${data.company.code}`, 'success');
            onDone();
            onClose();
        } catch {
            setError("Couldn't confirm the result. Close this and check the list before trying again.");
        } finally {
            setSaving(false);
        }
    };

    const n = data?.ready.length || 0;
    const left = data?.incomplete.length || 0;
    return (
        <Modal
            open={open}
            onClose={saving ? () => {} : onClose}
            size="lg"
            title="Number by joining date"
            description="Gives everyone without an employee ID the next numbers, longest-serving first."
            icon={<ModalIcon><ListOrdered /></ModalIcon>}
            onSubmit={submit}
            footer={<>
                <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
                <Button type="submit" isLoading={saving} disabled={!n || !confirmed || loading}>{n ? `Issue ${n} ${n === 1 ? 'ID' : 'IDs'}` : 'Issue IDs'}</Button>
            </>}
        >
            <div className="space-y-5">
                <div>
                    <FieldLabel htmlFor="num-company">Company</FieldLabel>
                    <select id="num-company" className={fieldClass} value={companyId} disabled={saving} onChange={e => { setError(''); setCompanyId(e.target.value); }}>
                        <option value="">Choose a company</option>
                        {active.map(c => <option key={c.id} value={c.id}>{c.legalName} ({c.code})</option>)}
                    </select>
                </div>

                {loading && <p className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" />Working out the order…</p>}

                {data && n > 0 && data.alreadyIssued > 0 && (
                    <p className="rounded-xl border border-[#232327] bg-[#18181B] p-3.5 text-sm text-zinc-400">
                        {data.company.code} has already issued {data.alreadyIssued} {data.alreadyIssued === 1 ? 'ID' : 'IDs'}. Those stay as they are, and these people continue from the next number.
                    </p>
                )}

                {data && left > 0 && (
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3.5 text-sm">
                        <p className="flex items-start gap-2 font-medium text-amber-200">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            {left} {left === 1 ? 'person is' : 'people are'} missing details and won&apos;t be numbered now. They&apos;ll get later numbers, even if they joined earlier, so it&apos;s best to complete them first.
                        </p>
                        <ul className="mt-2 max-h-28 space-y-1 overflow-y-auto pl-6 text-xs text-amber-100/80">
                            {data.incomplete.map(p => <li key={p.id}>{p.name}: needs {p.missing.join(' and ')}</li>)}
                        </ul>
                    </div>
                )}

                {data && n > 0 && (
                    <>
                        <div className="overflow-hidden rounded-xl border border-[#232327]">
                            <div className="max-h-72 overflow-y-auto">
                                <table className="w-full text-sm">
                                    <thead className="sticky top-0 bg-[#18181B] text-left text-xs text-zinc-500">
                                        <tr><th className="px-3 py-2.5 font-medium">New ID</th><th className="px-3 py-2.5 font-medium">Person</th><th className="px-3 py-2.5 font-medium">Joined</th></tr>
                                    </thead>
                                    <tbody>
                                        {data.ready.map(p => (
                                            <tr key={p.id} className="border-t border-[#1C1C1F]">
                                                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[13px] font-medium text-white">{p.employeeCode}</td>
                                                <td className="px-3 py-2.5 text-zinc-200">{p.name}</td>
                                                <td className="whitespace-nowrap px-3 py-2.5 text-zinc-400">{fmt(p.dateOfJoining)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <label className="flex cursor-pointer items-start gap-3 text-sm text-zinc-300">
                            <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-blue-500" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} disabled={saving} />
                            I&apos;ve checked the companies and joining dates. These IDs can&apos;t be renumbered afterwards.
                        </label>
                    </>
                )}

                {data && n === 0 && (
                    <p className="flex items-start gap-2 rounded-xl border border-[#232327] bg-[#18181B] p-3.5 text-sm text-zinc-400">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                        {left ? 'Nobody is ready to number yet. Fill in the missing details first.' : `Nobody in ${data.company.code} is waiting for an employee ID.`}
                    </p>
                )}

                {error && <p role="alert" className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
            </div>
        </Modal>
    );
}
