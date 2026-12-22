import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { useApi } from '@/lib/useApi';
import { ago, fmtDate, humanize, opts } from '@/lib/format';
import { Badge, Button, c, Chips, Empty, Fab, Facts, Group, ModuleIcon, Item, Screen, Search, Sheet, T, Tiles, tone, Wrap } from '@/ui';
import { IssueForm } from '@/ui/forms';

export default function Issues() {
  const { new: startNew } = useLocalSearchParams<{ new?: string }>();
  const { access } = useAuth();
  const me = useMe();
  const q = useApi('/api/issues');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('ALL');
  const [creating, setCreating] = useState(!!startNew);
  const [open, setOpen] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const list = (q.data?.issues || []).filter((i: any) => (status === 'ALL' || i.status === status) && `${i.title} ${i.project?.name || ''}`.toLowerCase().includes(text.toLowerCase()));
  const m = q.data?.meta;
  const canEdit = (i: any) => !access.readOnly && (access.lead || i.reporterId === me.id || i.assignedToId === me.id);
  return (
    <View style={{ flex: 1 }}>
      <Screen q={q}>
        {m && <Tiles items={[{ label: 'Active', value: m.activeCount, icon: 'pulse', color: c.blue, note: m.avgDaysOpen !== undefined ? `Open ${m.avgDaysOpen} days on average` : undefined }, { label: 'Critical', value: m.criticalCount, icon: 'flame', color: m.criticalCount ? c.red : c.green, note: m.criticalCount ? 'Needs action first' : 'None right now' }]} />}
        <Search value={text} onChange={setText} placeholder="Search issues" />
        <Chips value={status} onChange={setStatus} options={[{ value: 'ALL', label: 'All' }, ...opts('OPEN', 'RESOLVING', 'RESOLVED', 'CLOSED')]} />
        {list.length > 0 && <Group>{list.map((i: any) => <Item key={i.id} title={i.title} done={['RESOLVED', 'CLOSED'].includes(i.status)} left={<ModuleIcon icon="warning" color={tone(i.severity)} />} sub={[humanize(i.status), i.assignedTo?.name || i.reporter?.name, i.project?.name, ago(i.createdAt)].filter(Boolean).join(' · ')} right={<Badge value={i.severity} />} onPress={() => setOpen(i)} />)}</Group>}
        {!list.length && <Empty icon="shield-checkmark-outline" text="No issues here." />}
      </Screen>
      <Fab label="Report issue" onPress={() => setCreating(true)} />
      {creating && <IssueForm onClose={() => setCreating(false)} onDone={q.reload} />}
      {editing && <IssueForm issue={editing} onClose={() => setEditing(null)} onDone={q.reload} />}
      {open && <Sheet open title="Issue" onClose={() => setOpen(null)}>
        <T v="title">{open.title}</T><Wrap><Badge value={open.severity} /><Badge value={open.status} /></Wrap>
        {!!open.description && <T selectable>{open.description}</T>}
        <Facts items={[['Reported by', open.reporter?.name], ['Assigned to', open.assignedTo?.name || 'No one yet'], ['Project', open.project?.name], ['Reported', fmtDate(open.createdAt)], ['Resolution', open.resolution], ['Resolved by', open.resolvedBy?.name], ['Resolved', open.resolutionDate ? fmtDate(open.resolutionDate) : null]]} />
        {canEdit(open) && <Button title="Update issue" onPress={() => { const i = open; setOpen(null); setEditing(i); }} />}
      </Sheet>}
    </View>
  );
}
