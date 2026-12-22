import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { fmtDate, humanize, money } from '@/lib/format';
import { openLink, pickAndUpload } from '@/lib/pick';
import { attempt, Badge, Ring, Button, c, Card, Chips, confirm, Empty, Group, GUTTER, Hero, PersonItem, Row, Screen, Section, T, toast, Wrap } from '@/ui';
import { ExpenseForm, IssueForm, MilestoneForm, ProjectForm, TaskForm } from '@/ui/forms';
import { MilestoneItem, TaskItem } from '@/ui/work';

export default function ProjectDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { access } = useAuth();
  const me = useMe();
  const q = useApi(`/api/projects/${id}`);
  const docs = useApi<any[]>(`/api/documents?projectId=${id}`);
  const pages = useApi<any[]>(`/api/wiki?projectId=${id}`);
  const [tab, setTab] = useState('tasks');
  const [sheet, setSheet] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const p = q.data;
  const reload = async () => { await Promise.all([q.reload(), docs.reload(), pages.reload()]); };
  const manages = access.director || (me.role === 'MANAGER' && p?.managers.some((m: any) => m.id === me.id));
  const close = () => setSheet(null);
  const saved = () => { toast('Saved'); reload(); };
  const forms: Record<string, React.ReactNode> = {
    edit: <ProjectForm project={p} onClose={close} onDone={saved} />, task: <TaskForm projectId={id} onClose={close} onDone={saved} />, milestone: <MilestoneForm projectId={id} onClose={close} onDone={saved} />,
    expense: <ExpenseForm projectId={id} onClose={close} onDone={saved} />, issue: <IssueForm projectId={id} onClose={close} onDone={saved} />,
  };
  return (
    <Screen q={{ ...q, reload }}>{p && <>
      <Stack.Screen options={{ title: p.name }} />
      <Hero>
        <View style={{ gap: 8 }}><T v="display" accessibilityRole="header">{p.name}</T><T v="sub">{[humanize(p.status), p.space?.name, `Ends ${fmtDate(p.endDate)}`].filter(Boolean).join(' · ')}</T></View>
        <Row style={{ gap: 18 }}><Ring value={p.stats.progress} size={132}><T v="display">{p.stats.progress}%</T></Ring>
          <View style={{ flex: 1, gap: 8 }}><View><T v="h2">{p.stats.tasks.completed} of {p.stats.tasks.total}</T><T v="small">{p.isRestricted ? 'of your tasks done' : 'tasks done'}</T></View>
            {!p.isRestricted && <View><T v="h2">{money(p.stats.financial.spent)}</T><T v="small">spent of {money(p.stats.financial.budget)}</T></View>}</View></Row>
      </Hero>
      {!!p.description && <T color={c.soft}>{p.description}</T>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER }}>
        {access.assignWork && <><Button small kind="plain" icon="add" title="Task" onPress={() => setSheet('task')} /><Button small kind="plain" icon="add" title="Milestone" onPress={() => setSheet('milestone')} /></>}
        {!access.readOnly && <><Button small kind="plain" icon="add" title="Expense" onPress={() => setSheet('expense')} /><Button small kind="plain" icon="add" title="Issue" onPress={() => setSheet('issue')} /></>}
        {access.manager && <Button small kind="plain" icon="create-outline" title="Edit" onPress={() => setSheet('edit')} />}
      </ScrollView>
      <Chips value={tab} onChange={setTab} options={[{ value: 'tasks', label: `Tasks ${p.tasks.length}` }, { value: 'milestones', label: `Milestones ${p.milestones.length}` }, { value: 'team', label: 'Team' }, { value: 'expenses', label: 'Expenses' }, { value: 'files', label: 'Files' }, { value: 'pages', label: 'Pages' }]} />
      {tab === 'tasks' && (p.tasks.length ? <Group>{p.tasks.map((t: any) => <TaskItem key={t.id} t={{ ...t, project: null }} />)}</Group> : <Empty icon="checkbox-outline" text="No tasks yet." />)}
      {tab === 'milestones' && (p.milestones.length ? <Group>{p.milestones.map((m: any) => <MilestoneItem key={m.id} m={m} />)}</Group> : <Empty icon="flag-outline" text="No milestones yet." />)}
      {tab === 'team' && <><Section title="Managers">{p.managers.length ? <Group>{p.managers.map((m: any) => <PersonItem key={m.id} p={m} sub={m.email} />)}</Group> : <T v="sub">No manager set.</T>}</Section>
        <Section title="Working on it">{p.team?.length ? <Group>{p.team.map((m: any) => <PersonItem key={m.id} p={m} sub={m.role ? humanize(m.role) : m.email} />)}</Group> : <T v="sub">No one has tasks here yet.</T>}</Section></>}
      {tab === 'expenses' && (p.expenses.length ? p.expenses.map((e: any) => (
        <Card key={e.id}><Row style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>{money(e.amount)} · {humanize(e.category)}</T><Badge value={e.status} /></Row><T v="small">{e.user?.name} · {fmtDate(e.date)}{e.description ? ` · ${e.description}` : ''}</T>
          {access.approveExpenses && e.status === 'PENDING' && <Wrap><Button title="Approve" onPress={() => attempt(() => send('PATCH', `/api/expenses/${e.id}`, { status: 'APPROVED' })).then(q.reload)} /><Button kind="danger" title="Reject" onPress={() => attempt(() => send('PATCH', `/api/expenses/${e.id}`, { status: 'REJECTED' })).then(q.reload)} /></Wrap>}
        </Card>)) : <Empty icon="wallet-outline" text="No expenses yet." />)}
      {tab === 'files' && <>
        {!access.readOnly && <Button kind="plain" icon="cloud-upload-outline" title="Add a file" busy={busy} onPress={async () => { setBusy(true); await attempt(async () => { const f = await pickAndUpload(); if (f) await send('POST', '/api/documents', { projectId: id, name: f.name, type: f.name.split('.').pop()?.toUpperCase(), size: `${Math.max(1, Math.round(f.size / 1024))} KB`, url: f.url }); }); await docs.reload(); setBusy(false); }} />}
        {docs.data?.length ? docs.data.map(d => <Card key={d.id} onPress={() => openLink(d.url)}><Row><T style={{ flex: 1 }}>{d.name}</T>{(d.uploadedBy === me.id || access.director) && <Button kind="danger" title="Delete" onPress={() => confirm('Delete this file?', d.name, 'Delete', () => attempt(() => send('DELETE', '/api/documents', { id: d.id })).then(docs.reload))} />}</Row><T v="small">{d.type} · {d.size} · {fmtDate(d.createdAt)}</T></Card>) : <Empty icon="folder-open-outline" text="No files yet." />}
      </>}
      {tab === 'pages' && <>
        {!access.readOnly && <Button kind="plain" icon="add" title="New page" onPress={() => attempt(async () => { const w = await send('POST', '/api/wiki', { projectId: id, title: 'Untitled page' }); router.push(`/wiki/${w.id}`); })} />}
        {pages.data?.length ? pages.data.map(w => <Card key={w.id} onPress={() => router.push(`/wiki/${w.id}`)}><T>{w.title}</T><T v="small">Updated {fmtDate(w.updatedAt)}</T></Card>) : <Empty icon="document-text-outline" text="No pages yet." />}
      </>}
      {manages && <Button kind="danger" title="Delete project" onPress={() => confirm(`Delete ${p.name}?`, "Its tasks, milestones, expenses and files are deleted too. This can't be undone.", 'Delete', () => attempt(() => send('DELETE', `/api/projects?id=${id}`)).then(ok => { if (ok) router.back(); }))} />}
      {sheet && forms[sheet]}
    </>}</Screen>
  );
}
