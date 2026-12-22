import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { send } from '@/lib/api';
import { plain, REPORT_REASONS } from '@/lib/chat';
import { openLink } from '@/lib/pick';
import { useApi } from '@/lib/useApi';
import { ago, humanize } from '@/lib/format';
import { attempt, Badge, Button, confirm, c, Card, Chips, Empty, Facts, Row, Screen, Section, Stats, T } from '@/ui';

const NAMES: Record<string, string> = { googleSignIn: 'Google sign-in', email: 'Email', cronSecret: 'Scheduled jobs', ai: 'AI assistant' };
export default function Admin() {
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState(params.view === 'reports' ? 'reports' : 'health');
  const q = useApi(view === 'reports' ? '/api/chat/reports' : `/api/admin/system?view=${view}`);
  const d = q.data;
  return <Screen q={q}>
    <Chips value={view} onChange={setView} options={[{ value: 'health', label: 'Health' }, { value: 'logs', label: 'Activity log' }, { value: 'reports', label: 'Reported messages' }]} />
    {view === 'health' && d?.database && <>
      <Stats items={[['Database', d.database.ok ? `${d.database.latencyMs} ms` : 'Down', d.database.ok ? c.green : c.red], ['Memory', `${d.memoryMb} MB`], ...Object.entries(d.counts).map(([k, v]) => [humanize(k.replace(/([A-Z])/g, '_$1')), v] as [string, any])]} />
      <Facts items={[['Environment', d.environment], ['Running for', `${Math.floor(d.uptimeSeconds / 3600)}h ${Math.floor((d.uptimeSeconds % 3600) / 60)}m`], ['Node', d.node]]} />
      <Section title="Services">{Object.entries(d.configured).map(([k, on]) => <Card key={k}><Row style={{ justifyContent: 'space-between' }}><T>{NAMES[k] || k}</T><Badge label={on ? 'Set up' : 'Not set up'} color={on ? c.green : c.amber} /></Row></Card>)}</Section>
      <Button kind="plain" title="Manage people and roles" onPress={() => router.push('/team')} />
    </>}
    {view === 'reports' && d?.reports && (d.reports.length ? d.reports.map((r: any) => <Reported key={r.id} r={r} onDone={q.reload} />) : <Empty icon="shield-checkmark" text="Nothing has been reported." />)}
    {view === 'logs' && (d?.activities?.length ? d.activities.map((a: any) => <Card key={a.id}><T>{humanize(a.action)}</T><T v="small">{a.user?.name || a.user?.email} · {a.project?.name} · {ago(a.timestamp)}</T></Card>) : <Empty text="No activity yet." />)}
  </Screen>;
}

function Reported({ r, onDone }: { r: any; onDone: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const act = async (action: 'REMOVE' | 'DISMISS') => { setBusy(true); await attempt(() => send('PATCH', '/api/chat/reports', { id: r.id, action })); await onDone(); setBusy(false); };
  const open = r.status === 'OPEN';
  return <Card>
    <Row style={{ justifyContent: 'space-between' }}><T style={{ fontWeight: '600', flexShrink: 1 }}>{r.sender.name || 'Someone'}</T><Badge label={open ? REPORT_REASONS[r.reason] || 'Reported' : r.status === 'REMOVED' ? 'Removed' : 'No action needed'} color={open ? c.amber : c.grey} /></Row>
    <T v="small">{r.channelName || 'Direct message'} · reported by {r.reporter.name || 'someone'} {ago(r.createdAt)}</T>
    {!!r.content && <T>{plain(r.content)}</T>}
    {(r.attachments || []).map((a: any, i: number) => <Button key={i} small kind="plain" icon="attach" title={a.name || 'Attachment'} onPress={() => openLink(a.url)} />)}
    {open && <Row><Button small kind="danger" title="Remove message" busy={busy} onPress={() => confirm('Remove this message?', 'It disappears from the chat for everyone. The report keeps a copy.', 'Remove', () => act('REMOVE'))} /><Button small kind="plain" title="No action needed" disabled={busy} onPress={() => act('DISMISS')} /></Row>}
  </Card>;
}
