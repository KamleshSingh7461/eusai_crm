import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { useApi } from '@/lib/useApi';
import { csv, dayKey, humanize, isPast, opts, PRIORITY } from '@/lib/format';
import { attempt, Avatar, Badge, Button, c, Chips, Empty, Group, GUTTER, IconButton, Ring, Row, Screen, Search, Select, Sheet, T, Tiles, toast, tone } from '@/ui';
import { CompleteForm, PRIORITIES } from '@/ui/forms';
import { TaskItem } from '@/ui/work';

const COLUMNS = [['TODO', 'To do'], ['IN_PROGRESS', 'In progress'], ['REVIEW', 'In review'], ['DONE', 'Done']];
const late = (t: any) => t.status !== 'DONE' && isPast(t.deadline);

export default function Tasks() {
  const params = useLocalSearchParams<{ filter?: string }>();
  // opening the tab from a dashboard tile starts on that filter
  return <List key={params.filter || 'open'} start={params.filter || 'open'} />;
}

function List({ start }: { start: string }) {
  const { access } = useAuth();
  const me = useMe();
  const { width } = useWindowDimensions();
  const q = useApi('/api/tasks');
  const [text, setText] = useState('');
  const [show, setShow] = useState(start);
  const [board, setBoard] = useState(false);
  const [filtering, setFiltering] = useState(false);
  const [f, setF] = useState({ priority: '', person: '', role: '' });
  const [finishing, setFinishing] = useState<string | null>(null);
  const [count, setCount] = useState(40);
  const all: any[] = useMemo(() => q.data?.tasks || [], [q.data]);
  const tests: Record<string, (t: any) => boolean> = { open: t => t.status !== 'DONE', mine: t => t.userId === me.id && t.status !== 'DONE', overdue: late, review: t => t.status === 'REVIEW', done: t => t.status === 'DONE', all: () => true };
  const base = all.filter(t => `${t.title} ${t.description || ''} ${t.assignedTo?.name || ''} ${t.project?.name || ''}`.toLowerCase().includes(text.toLowerCase()) && (!f.priority || String(t.priority) === f.priority) && (!f.person || t.userId === f.person) && (!f.role || t.assignedTo?.role === f.role));
  const list = base.filter(tests[show] || tests.open);
  const people = useMemo(() => {
    const by = new Map<string, any>();
    for (const t of all) if (t.assignedTo) { const p = by.get(t.userId) || { ...t.assignedTo, id: t.userId, total: 0, done: 0, late: 0 }; p.total++; if (t.status === 'DONE') p.done++; if (late(t)) p.late++; by.set(t.userId, p); }
    return [...by.values()].sort((a, b) => b.total - a.total);
  }, [all]);
  const done = all.filter(t => t.status === 'DONE').length;
  const filters = Object.values(f).filter(Boolean).length;
  const item = (t: any) => <TaskItem key={t.id} t={t} who={access.viewsAll} mine={t.userId === me.id} onChange={q.reload} onDone={() => setFinishing(t.id)} />;
  const share = () => attempt(() => Share.share({ title: 'Tasks', message: csv([['Task', 'Status', 'Priority', 'Deadline', 'Overdue', 'Project', 'Assigned to'], ...list.map(t => [t.title, humanize(t.status), humanize(PRIORITY[t.priority]), dayKey(new Date(t.deadline)), late(t) ? 'Yes' : 'No', t.project?.name, t.assignedTo?.name])]) }));
  return (
    <Screen q={q}>
      <Tiles items={[
        { label: 'Completed', value: `${all.length ? Math.round((done / all.length) * 100) : 0}%`, icon: 'trending-up', color: c.green, note: `${done} of ${all.length} done`, onPress: () => setShow('done') },
        { label: 'Overdue', value: all.filter(late).length, icon: 'alert-circle', color: all.some(late) ? c.red : c.green, note: 'Past the deadline', onPress: () => setShow('overdue') },
      ]} />
      {access.viewsAll && people.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER, flexGrow: 0 }} contentContainerStyle={{ gap: 10, paddingHorizontal: GUTTER }}>
        {people.map(p => { const on = f.person === p.id; const pct = Math.round((p.done / p.total) * 100); return <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${p.name}, ${p.done} of ${p.total} done${p.late ? `, ${p.late} late` : ''}`} onPress={() => setF({ ...f, person: on ? '' : p.id })} style={{ width: 92, alignItems: 'center', gap: 4, opacity: f.person && !on ? 0.45 : 1 }}><Ring value={pct} size={84}><Avatar name={p.name} size={54} /></Ring><T v="sub" color={c.text} numberOfLines={1} style={{ fontWeight: '600' }}>{p.name.split(' ')[0]}</T><T v="small" color={p.late ? c.red : undefined}>{p.late ? `${p.late} late` : `${p.done}/${p.total} done`}</T></Pressable>; })}
      </ScrollView>}
      <Row><View style={{ flex: 1 }}><Search value={text} onChange={setText} placeholder="Search tasks" /></View><IconButton icon={filters ? 'funnel' : 'funnel-outline'} label={filters ? `Filters, ${filters} on` : 'Filters'} color={filters ? c.accent : c.sub} onPress={() => setFiltering(true)} /><IconButton icon={board ? 'list' : 'albums-outline'} label={board ? 'Show as list' : 'Show as board'} color={c.sub} onPress={() => setBoard(!board)} /></Row>
      {!board && <Chips value={show} onChange={v => { setShow(v); setCount(40); }} options={[{ value: 'open', label: 'Open' }, ...(access.viewsAll ? [{ value: 'mine', label: 'Mine' }] : []), { value: 'overdue', label: 'Overdue' }, { value: 'review', label: 'In review' }, { value: 'done', label: 'Done' }, { value: 'all', label: 'All' }]} />}
      {board ? <ScrollView horizontal decelerationRate="fast" snapToInterval={Math.min(width * 0.82, 340) + 12} showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ gap: 12, paddingHorizontal: GUTTER }}>
        {COLUMNS.map(([id, label]) => { const col = base.filter(t => t.status === id); return <View key={id} style={{ width: Math.min(width * 0.82, 340), gap: 10 }}><Row><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: tone(id) }} /><T v="h2">{label}</T><T v="sub">{col.length}</T></Row>{col.length ? <Group>{col.slice(0, 25).map(item)}</Group> : <Empty text="Nothing here." />}{col.length > 25 && <T v="small">And {col.length - 25} more in the list view.</T>}</View>; })}
      </ScrollView> : list.length ? <Group>{list.slice(0, count).map(item)}</Group>
        : <Empty icon="checkbox-outline" text={all.length ? 'No tasks match.' : access.lead ? 'Assign the first task to your team.' : 'Tasks assigned to you appear here.'} />}
      {!board && list.length > count && <Button kind="plain" title={`Show more (${list.length - count} left)`} onPress={() => setCount(count + 40)} />}
      <Sheet open={filtering} title="Filter tasks" onClose={() => setFiltering(false)} footer={<Button title={`Show ${list.length} tasks`} onPress={() => setFiltering(false)} />}>
        <Select label="Priority" value={f.priority} options={PRIORITIES} allowNone="Any priority" onChange={priority => setF({ ...f, priority })} />
        {access.viewsAll && <><Select label="Assigned to" value={f.person} options={people.map(p => ({ value: p.id, label: p.name, hint: humanize(p.role) }))} allowNone="Anyone" onChange={person => setF({ ...f, person })} />
          <Select label="Role" value={f.role} options={opts('MANAGER', 'TEAM_LEADER', 'EMPLOYEE', 'INTERN')} allowNone="Any role" onChange={role => setF({ ...f, role })} /></>}
        {filters > 0 && <Button kind="plain" title="Clear filters" onPress={() => setF({ priority: '', person: '', role: '' })} />}
        <Button kind="plain" icon="share-outline" title="Share this list as CSV" disabled={!list.length} onPress={share} />
      </Sheet>
      {finishing && <CompleteForm path={`/api/tasks/${finishing}`} status={{ status: 'DONE' }} onClose={() => setFinishing(null)} onDone={() => { toast('Task done'); q.reload(); }} />}
      {filters > 0 && f.person && <Row style={{ justifyContent: 'center' }}><Badge label={people.find(p => p.id === f.person)?.name || 'One person'} color={c.accent} /></Row>}
    </Screen>
  );
}
