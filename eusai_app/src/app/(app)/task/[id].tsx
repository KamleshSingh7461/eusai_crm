import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { ago, due, fmtDate, fmtDateTime, humanize } from '@/lib/format';
import { attempt, Avatar, Badge, Button, c, Card, Chevron, confirm, Empty, Group, Icon, ModuleIcon, Item, Row, Screen, Section, T, toast, tone, Wrap } from '@/ui';
import { tick } from '@/ui/brand';
import { CompleteForm, TaskForm } from '@/ui/forms';
import { Comments } from '@/ui/Comments';
import { PriorityBadge } from '@/ui/work';

const STEPS = [['TODO', 'To do'], ['IN_PROGRESS', 'In progress'], ['REVIEW', 'Review'], ['DONE', 'Done']];

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { access } = useAuth();
  const me = useMe();
  const q = useApi('/api/tasks');
  const [sheet, setSheet] = useState<'edit' | 'done' | null>(null);
  const t = q.data?.tasks.find((x: any) => x.id === id);
  if (!t) return <Screen q={q}><Empty text="This task no longer exists, or you can't see it." /></Screen>;
  const open = t.status !== 'DONE';
  const d = due(t.deadline);
  const mine = t.userId === me.id;
  const step = STEPS.findIndex(s => s[0] === t.status);
  const move = (status: string) => { tick(); if (status === t.status) return; if (status === 'DONE') setSheet('done'); else attempt(() => send('PATCH', `/api/tasks/${id}`, { status })).then(ok => { if (ok) toast(`Moved to ${humanize(status).toLowerCase()}`); q.reload(); }); };
  return (
    <Screen q={q}>
      <Wrap><Badge value={t.status} /><PriorityBadge p={t.priority} />{open && d.late && <Badge label={d.text} color={c.red} />}</Wrap>
      <T v="display" accessibilityRole="header">{t.title}</T>
      {!!t.description && <T selectable color={c.soft}>{t.description}</T>}

      <Card style={{ gap: 16 }}>
        <Row style={{ gap: 6 }}>{STEPS.map(([s, label], i) => (
          <Pressable key={s} accessibilityRole="button" accessibilityLabel={`Set status to ${label}`} accessibilityState={{ selected: i === step, disabled: !mine }} disabled={!mine} onPress={() => move(s)} style={{ flex: 1, gap: 8, paddingVertical: 6 }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: i <= step ? tone(t.status) : c.raised }} />
            <T v="small" color={i === step ? c.text : undefined} style={{ textAlign: 'center', fontWeight: i === step ? '600' : '400' }}>{label}</T>
          </Pressable>
        ))}</Row>
        {mine ? open && <Button icon={t.status === 'TODO' ? 'play' : 'checkmark'} title={t.status === 'TODO' ? 'Start task' : 'Mark as done'} onPress={() => move(t.status === 'TODO' ? 'IN_PROGRESS' : 'DONE')} /> : <T v="small">Only {t.assignedTo?.name || 'the person assigned'} can change the status.</T>}
      </Card>

      <Group>
        <Item title={t.assignedTo?.name || 'Unassigned'} sub={t.assignedTo ? ['Assigned to', humanize(t.assignedTo.role)].filter(Boolean).join(' · ') : 'Assigned to'} left={<Avatar name={t.assignedTo?.name} size={38} />} right={access.viewsAll && t.userId ? <Chevron /> : undefined} onPress={access.viewsAll && t.userId ? () => router.push(`/person/${t.userId}`) : undefined} />
        <Item title={fmtDate(t.deadline)} sub={open ? `Deadline · ${d.text}` : 'Deadline'} subColor={open && d.late ? c.red : undefined} left={<ModuleIcon icon="calendar" color={open && d.late ? c.red : c.blue} />} />
        <Item title={t.project?.name || 'No project'} sub="Project" left={<ModuleIcon icon="briefcase" color={c.violet} />} right={t.project ? <Chevron /> : undefined} onPress={t.project ? () => router.push(`/project/${t.projectId || t.project.id}`) : undefined} />
        <Item title={fmtDateTime(t.updatedAt)} sub="Last updated" left={<ModuleIcon icon="time" color={c.grey} />} />
      </Group>

      <Section title="Completion notes and evidence">{t.comments?.length ? <Comments items={t.comments} /> : <T v="sub">Notes and proof are added when the task is marked done.</T>}</Section>

      {access.lead && <Wrap>
        <Button kind="plain" icon="create-outline" title="Edit" onPress={() => setSheet('edit')} />
        {open && d.late && t.assignedTo && <Button kind="plain" icon="notifications-outline" title="Send reminder" onPress={() => attempt(() => send('POST', '/api/notifications/overdue', { entityType: 'TASK', entityId: id })).then(ok => { if (ok) toast(`Reminder sent to ${t.assignedTo.name}`); })} />}
        {access.manager && <Button kind="danger" icon="trash-outline" title="Delete" onPress={() => confirm('Delete this task?', "This can't be undone.", 'Delete', () => attempt(() => send('DELETE', `/api/tasks?id=${id}`)).then(ok => { if (ok) { toast('Task deleted'); router.back(); } }))} />}
      </Wrap>}
      {!!t.createdAt && <Row><Icon name="add-circle-outline" size={15} color={c.dim} /><T v="small">Created {ago(t.createdAt)}</T></Row>}
      {sheet === 'edit' && <TaskForm task={t} onClose={() => setSheet(null)} onDone={() => { toast('Task saved'); q.reload(); }} />}
      {sheet === 'done' && <CompleteForm path={`/api/tasks/${id}`} status={{ status: 'DONE' }} onClose={() => setSheet(null)} onDone={() => { toast('Task done'); q.reload(); }} />}
    </Screen>
  );
}
