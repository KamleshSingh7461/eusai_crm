import { useState } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { ago, fmtDate, humanize, plural } from '@/lib/format';
import { attempt, Badge, Button, c, Card, Chips, Empty, Group, ModuleIcon, Item, PersonItem, Row, Screen, T, Wrap } from '@/ui';
import { ProjectForm } from '@/ui/forms';
import { SpaceForm } from '@/ui/SpaceForm';
import { MilestoneItem, TaskItem } from '@/ui/work';

export default function Space() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { access } = useAuth();
  const me = useMe();
  const q = useApi(`/api/spaces/${id}`);
  const [tab, setTab] = useState('projects');
  const [sheet, setSheet] = useState<'edit' | 'project' | null>(null);
  const s = q.data;
  const canManage = access.director || (me.role === 'MANAGER' && s?.managerId === me.id);
  const tasks = (s?.projects || []).flatMap((p: any) => p.tasks.map((t: any) => ({ ...t, project: p.name })));
  const milestones = (s?.projects || []).flatMap((p: any) => p.milestones.map((m: any) => ({ ...m, project: p.name })));
  return (
    <Screen q={q}>{s && <>
      <Stack.Screen options={{ title: s.name }} />
      <Row style={{ gap: 14 }}><ModuleIcon icon="business" color={s.color} size={54} /><View style={{ flex: 1 }}><T v="title">{s.name}</T><T v="sub">{plural(s.projects.length, 'project')} · {plural(s.members.length, 'member')}</T></View></Row>
      {!!s.description && <T color={c.soft}>{s.description}</T>}
      <Wrap>
        {canManage && <Button kind="plain" icon="create-outline" title="Edit and members" onPress={() => setSheet('edit')} />}
        {access.createProject && <Button kind="plain" icon="add" title="Project" onPress={() => setSheet('project')} />}
        {!access.readOnly && <Button kind="plain" icon="add" title="Page" onPress={() => attempt(async () => { const w = await send('POST', '/api/wiki', { spaceId: id, title: 'Untitled page' }); router.push(`/wiki/${w.id}`); })} />}
      </Wrap>
      <Chips value={tab} onChange={setTab} options={[['projects', 'Projects'], ['tasks', 'Tasks'], ['milestones', 'Milestones'], ['members', 'Members'], ['pages', 'Pages'], ['activity', 'Activity']].map(([value, label]) => ({ value, label }))} />
      {tab === 'projects' && (s.projects.length ? <Group>{s.projects.map((p: any) => <Item key={p.id} title={p.name} sub={`${p._count.tasks} tasks · ${p._count.milestones} milestones`} left={<ModuleIcon icon="briefcase" color={c.blue} />} right={<Badge value={p.status} />} onPress={() => router.push(`/project/${p.id}`)} />)}</Group> : <Empty icon="briefcase-outline" text="No projects yet." />)}
      {tab === 'tasks' && (tasks.length ? <Group>{tasks.map((t: any) => <TaskItem key={t.id} t={t} />)}</Group> : <Empty icon="checkbox-outline" text="No tasks yet." />)}
      {tab === 'milestones' && (milestones.length ? <Group>{milestones.map((m: any) => <MilestoneItem key={m.id} m={m} />)}</Group> : <Empty icon="flag-outline" text="No milestones yet." />)}
      {tab === 'members' && (s.members.length ? <Group>{s.members.map((p: any) => <PersonItem key={p.id} p={p} onPress={access.viewsAll ? () => router.push(`/person/${p.id}`) : undefined} />)}</Group> : <Empty icon="people-outline" text="No members yet." />)}
      {tab === 'pages' && (s.wikiPages.length ? s.wikiPages.map((w: any) => <Card key={w.id} onPress={() => router.push(`/wiki/${w.id}`)}><T>{w.title}</T><T v="small">Updated {fmtDate(w.updatedAt)}</T></Card>) : <Empty text="No pages yet." />)}
      {tab === 'activity' && (s.recentActivities.length ? s.recentActivities.map((a: any) => <Card key={a.id}><T>{a.user?.name} · {humanize(a.action)}</T><T v="small">{a.project?.name} · {ago(a.timestamp)}</T></Card>) : <Empty text="No activity yet." />)}
      {sheet === 'edit' && <SpaceForm space={s} onClose={() => setSheet(null)} onDone={q.reload} />}
      {sheet === 'project' && <ProjectForm spaceId={id} onClose={() => setSheet(null)} onDone={q.reload} />}
    </>}</Screen>
  );
}
