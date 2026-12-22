import { useState } from 'react';
import { router } from 'expo-router';
import { useApi } from '@/lib/useApi';
import { ago, humanize } from '@/lib/format';
import { Badge, Button, c, Card, Chips, Empty, Facts, Row, Screen, Section, Stats, T } from '@/ui';

const NAMES: Record<string, string> = { googleSignIn: 'Google sign-in', email: 'Email', cronSecret: 'Scheduled jobs', ai: 'AI assistant' };
export default function Admin() {
  const [view, setView] = useState('health');
  const q = useApi(`/api/admin/system?view=${view}`);
  const d = q.data;
  return <Screen q={q}>
    <Chips value={view} onChange={setView} options={[{ value: 'health', label: 'Health' }, { value: 'logs', label: 'Activity log' }]} />
    {view === 'health' && d?.database && <>
      <Stats items={[['Database', d.database.ok ? `${d.database.latencyMs} ms` : 'Down', d.database.ok ? c.green : c.red], ['Memory', `${d.memoryMb} MB`], ...Object.entries(d.counts).map(([k, v]) => [humanize(k.replace(/([A-Z])/g, '_$1')), v] as [string, any])]} />
      <Facts items={[['Environment', d.environment], ['Running for', `${Math.floor(d.uptimeSeconds / 3600)}h ${Math.floor((d.uptimeSeconds % 3600) / 60)}m`], ['Node', d.node]]} />
      <Section title="Services">{Object.entries(d.configured).map(([k, on]) => <Card key={k}><Row style={{ justifyContent: 'space-between' }}><T>{NAMES[k] || k}</T><Badge label={on ? 'Set up' : 'Not set up'} color={on ? c.green : c.amber} /></Row></Card>)}</Section>
      <Button kind="plain" title="Manage people and roles" onPress={() => router.push('/team')} />
    </>}
    {view === 'logs' && (d?.activities?.length ? d.activities.map((a: any) => <Card key={a.id}><T>{humanize(a.action)}</T><T v="small">{a.user?.name || a.user?.email} · {a.project?.name} · {ago(a.timestamp)}</T></Card>) : <Empty text="No activity yet." />)}
  </Screen>;
}
