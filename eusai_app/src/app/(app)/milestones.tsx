import { useState } from 'react';
import { View } from 'react-native';
import { useAuth, useMe } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { fmtDate, humanize, isPast, opts } from '@/lib/format';
import { attempt, Badge, Ring, Button, c, Chips, confirm, Empty, Fab, Facts, Group, Input, Row, Screen, Search, Section, Sheet, T, Tiles, toast, Wrap } from '@/ui';
import { CATEGORIES, CompleteForm, MilestoneForm } from '@/ui/forms';
import { Comments } from '@/ui/Comments';
import { MilestoneItem } from '@/ui/work';

const late = (m: any) => m.status !== 'COMPLETED' && isPast(m.targetDate);

export default function Milestones() {
  const { access } = useAuth();
  const q = useApi<any[]>('/api/milestones');
  const [category, setCategory] = useState('ALL');
  const [text, setText] = useState('');
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const list = (q.data || []).filter(m => (category === 'ALL' || m.category === category) && `${m.title} ${m.ownerUser?.name || ''} ${m.university?.name || ''}`.toLowerCase().includes(text.toLowerCase()));
  const current = q.data?.find(m => m.id === openId);
  return (
    <View style={{ flex: 1 }}>
      <Screen q={q}>
        {q.data && <Tiles items={[{ label: 'Open', value: q.data.filter(m => m.status !== 'COMPLETED').length, icon: 'flag', color: c.violet, note: `${q.data.filter(m => m.status === 'COMPLETED').length} completed` }, { label: 'At risk', value: q.data.filter(m => m.status !== 'COMPLETED' && (m.isFlagged || m.status === 'DELAYED' || late(m))).length, icon: 'warning', color: c.amber, note: 'Delayed, flagged or late' }]} />}
        <Search value={text} onChange={setText} placeholder="Search milestones" />
        <Chips value={category} onChange={setCategory} options={[{ value: 'ALL', label: 'All' }, ...CATEGORIES]} />
        {list.length > 0 && <Group>{list.slice(0, 150).map(m => <MilestoneItem key={m.id} m={m} onPress={() => setOpenId(m.id)} />)}</Group>}
        {!list.length && <Empty icon="flag-outline" text="No milestones here." />}
      </Screen>
      {access.assignWork && <Fab label="New milestone" onPress={() => setCreating(true)} />}
      {creating && <MilestoneForm onClose={() => setCreating(false)} onDone={q.reload} />}
      {current && <Detail key={current.id} m={current} onClose={() => setOpenId(null)} reload={q.reload} />}
    </View>
  );
}

function Detail({ m, onClose, reload }: { m: any; onClose: () => void; reload: () => Promise<void> }) {
  const { access } = useAuth();
  const me = useMe();
  const [remarks, setRemarks] = useState(m.remarks || '');
  const [completing, setCompleting] = useState(false);
  const path = `/api/milestones/${m.id}`;
  const patch = (body: object) => attempt(() => send('PATCH', path, body)).then(reload);
  const canUpdate = !access.readOnly && (m.owner === me.id || access.lead);
  if (completing) return <CompleteForm path={path} status={{ status: 'COMPLETED', progress: 100 }} onClose={() => setCompleting(false)} onDone={reload} />;
  return (
    <Sheet open title="Milestone" onClose={onClose}>
      <Row style={{ gap: 16 }}><Ring value={m.progress} size={84} /><T v="title" style={{ flex: 1 }}>{m.title}</T></Row>
      <Wrap><Badge value={m.status} /><Badge value={m.priority} label={`${humanize(m.priority)} priority`} />{m.isFlagged && <Badge label="Flagged" color={c.red} />}{late(m) && <Badge value="OVERDUE" />}</Wrap>
      {!!m.description && <T>{m.description}</T>}
      <Facts items={[['Owner', m.ownerUser?.name], ['Target date', fmtDate(m.targetDate)], ['Category', humanize(m.category)], ['MOU type', m.mouType], ['University', m.university?.name], ['Project', m.project?.name], ['Completed', m.completedDate ? fmtDate(m.completedDate) : null]]} />
      {canUpdate && <>
        <Section title="Status"><Chips value={m.status} options={opts('PENDING', 'IN_PROGRESS', 'DELAYED', 'COMPLETED')} onChange={status => (status === 'COMPLETED' ? setCompleting(true) : patch({ status }))} /></Section>
        <Section title="Progress"><Chips value={String(m.progress)} options={[0, 25, 50, 75, 100].map(n => ({ value: String(n), label: `${n}%` }))} onChange={v => patch({ progress: Number(v) })} /></Section>
      </>}
      {access.lead ? <Section title="Manager's remarks"><Input multiline value={remarks} onChangeText={setRemarks} placeholder="Notes for the owner" /><Wrap><Button title="Save remarks" onPress={() => patch({ remarks })} /><Button kind={m.isFlagged ? 'plain' : 'danger'} title={m.isFlagged ? 'Remove flag' : 'Flag'} onPress={() => patch({ isFlagged: !m.isFlagged })} /></Wrap></Section> : !!m.remarks && <Facts items={[["Manager's remarks", m.remarks]]} />}
      {access.lead && late(m) && <Button kind="plain" icon="notifications-outline" title="Send overdue reminder" onPress={() => attempt(async () => { await send('POST', '/api/notifications/overdue', { entityType: 'MILESTONE', entityId: m.id }); toast('Reminder sent'); })} />}
      <Section title="Completion notes and evidence">{m.comments?.length ? <Comments items={m.comments} /> : <T v="sub">Nothing added yet.</T>}</Section>
      {access.manager && <Button kind="danger" title="Delete milestone" onPress={() => confirm('Delete this milestone?', "This can't be undone.", 'Delete', () => attempt(() => send('DELETE', path)).then(ok => { if (ok) { onClose(); reload(); } }))} />}
    </Sheet>
  );
}
