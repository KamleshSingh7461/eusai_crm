import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useApi } from '@/lib/useApi';
import { ageMs, dayKey, fmtDate, fmtDateTime, fmtTime } from '@/lib/format';
import { openLink } from '@/lib/pick';
import { Button, c, Chevron, Chips, Empty, Fab, Facts, Group, Item, MonthGrid, PersonRow, Row, Screen, Section, Sheet, T } from '@/ui';
import { MeetingForm } from '@/ui/MeetingForm';

export default function Meetings() {
  const q = useApi<any[]>('/api/calendar');
  const [view, setView] = useState('upcoming');
  const [month, setMonth] = useState(new Date());
  const [day, setDay] = useState(dayKey(new Date()));
  const [open, setOpen] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const marks = useMemo(() => Object.fromEntries((q.data || []).map(m => [dayKey(new Date(m.startTime)), c.accent])), [q.data]);
  const list = (q.data || []).filter(m => (view === 'calendar' ? dayKey(new Date(m.startTime)) === day : view === 'past' ? ageMs(m.endTime) > 0 : ageMs(m.endTime) <= 0));
  if (view === 'past') list.reverse();
  return (
    <View style={{ flex: 1 }}>
      <Screen q={q}>
        <Chips value={view} onChange={setView} options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'calendar', label: 'Calendar' }, { value: 'past', label: 'Past' }]} />
        {view === 'calendar' && <MonthGrid month={month} onMonth={setMonth} selected={day} marks={marks} onPick={setDay} />}
        {list.length > 0 && <Group>{list.map(m => <Item key={m.id} title={m.title} sub={`${fmtTime(m.startTime)} to ${fmtTime(m.endTime)}${m.source === 'GOOGLE' ? ' · Google' : ''}`} onPress={() => setOpen(m)} left={<View style={{ width: 46, borderRadius: 13, backgroundColor: c.brand + '40', alignItems: 'center', paddingVertical: 5 }}><T v="small" color={c.accent} style={{ fontWeight: '600' }}>{fmtDate(m.startTime).split(' ')[1]}</T><T v="h2">{fmtDate(m.startTime).split(' ')[0]}</T></View>} right={m.meetingLink && view !== 'past' ? undefined : <Chevron />} below={m.meetingLink && view !== 'past' ? <Row><Button small title="Join" icon="videocam" onPress={() => openLink(m.meetingLink)} /></Row> : undefined} />)}</Group>}
        {!list.length && <Empty icon="calendar-outline" text={view === 'calendar' ? `Nothing on ${fmtDate(day)}.` : 'No meetings here.'} />}
      </Screen>
      <Fab label="New meeting" onPress={() => setCreating(true)} />
      {creating && <MeetingForm day={view === 'calendar' ? day : dayKey(new Date())} onClose={() => setCreating(false)} onDone={q.reload} />}
      {open && <Sheet open title="Meeting" onClose={() => setOpen(null)}><T v="title">{open.title}</T>{!!open.description && <T>{open.description}</T>}<Facts items={[['Starts', fmtDateTime(open.startTime)], ['Ends', fmtDateTime(open.endTime)], ['Where', open.location], ['Organiser', open.organizer?.name]]} />{!!open.meetingLink && <Button title="Join" icon="videocam-outline" onPress={() => openLink(open.meetingLink)} />}<Section title="People">{(open.attendees || []).map((a: any) => <PersonRow key={a.id || a.email} p={a} sub={a.role ? undefined : a.email} />)}</Section></Sheet>}
    </View>
  );
}
