import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { fmtDate, humanize, isPast } from '@/lib/format';
import { openLink } from '@/lib/pick';
import { attempt, Avatar, Badge, Button, c, Card, Chips, Empty, Facts, Hero, PersonRow, Row, Screen, Section, T, Tiles, Wrap } from '@/ui';

export default function Person() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { access } = useAuth();
  const me = useMe();
  const q = useApi(`/api/users/${id}`);
  const job = useApi(`/api/employees/${id}`);
  const [tab, setTab] = useState('work');
  const u = q.data;
  return (
    <Screen q={q}>{u && <>
      <Hero><Row style={{ gap: 16 }}><Avatar name={u.name || u.email} image={u.image} size={84} /><View style={{ flex: 1, gap: 2 }}><T v="display">{u.name || u.email}</T><T v="sub">{[job.data?.employee.designation, humanize(u.role), u.company?.code].filter(Boolean).join(' · ')}</T>{u.isSuspended && <T style={{ fontWeight: '600' }}>Access suspended</T>}</View></Row></Hero>
      <Wrap>
        {id !== me.id && !access.readOnly && <Button icon="chatbubble-outline" title="Message" onPress={() => attempt(async () => { const ch = await send('POST', '/api/chat/direct', { recipientId: id }); router.push(`/chat/${ch.id}`); })} />}
        <Button kind="plain" icon="mail-outline" title="Email" onPress={() => openLink(`mailto:${u.email}`)} />
        {access.employeeIds && job.data?.canEdit && <Button kind="plain" icon="id-card-outline" title="Employment" onPress={() => router.push(`/employee/${id}`)} />}
      </Wrap>
      <Tiles items={[{ label: 'Open tasks', value: u.activeTasks.length, icon: 'checkbox', color: c.blue }, { label: 'Milestones', value: u.activeMilestones.length, icon: 'flag', color: c.violet }, { label: 'Reports', value: u.dailyReports.length, icon: 'document-text', color: c.green }, { label: 'Rank', value: u.rank ? `#${u.rank}` : '–', icon: 'trophy', color: c.amber }]} />
      <Facts items={[['Email', u.email], ['Department', u.department], ['Employee ID', job.data?.employee.employeeCode], ['Designation', job.data?.employee.designation], ['Joined', job.data?.employee.dateOfJoining && fmtDate(job.data.employee.dateOfJoining)]]} />
      <Chips value={tab} onChange={setTab} options={[{ value: 'work', label: 'Work' }, { value: 'reports', label: 'Reports' }, { value: 'people', label: 'People' }]} />
      {tab === 'work' && <>{[...u.activeTasks.map((t: any) => ({ ...t, due: t.deadline })), ...u.activeMilestones.map((m: any) => ({ ...m, due: m.targetDate }))].map((t: any) => <Card key={t.id}><Row style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>{t.title}</T><Badge value={t.status} /></Row><T v="small" color={isPast(t.due) ? c.red : undefined}>Due {fmtDate(t.due)}{t.project ? ` · ${t.project.name}` : ''}</T></Card>)}{!u.activeTasks.length && !u.activeMilestones.length && <Empty text="No open work." />}</>}
      {tab === 'reports' && (u.dailyReports.length ? u.dailyReports.map((r: any) => <Card key={r.id}><Row style={{ justifyContent: 'space-between' }}><T>{fmtDate(r.date)}</T><T v="small">{r.tasksCompleted} tasks · {r.hoursWorked}h</T></Row><T v="sub">{r.accomplishments}</T>{!!r.challenges && <T v="sub" color={c.amber}>{r.challenges}</T>}</Card>) : <Empty text="No reports yet." />)}
      {tab === 'people' && <>
        <Section title="Reports to">{u.reportingManagers.length ? u.reportingManagers.map((p: any) => <PersonRow key={p.id} p={p} />) : <Empty text="No manager set." />}</Section>
        <Section title="Direct reports">{u.reportingSubordinates.length ? u.reportingSubordinates.map((p: any) => <PersonRow key={p.id} p={p} onPress={() => router.push(`/person/${p.id}`)} />) : <Empty text="No direct reports." />}</Section>
      </>}
    </>}</Screen>
  );
}
