import { useState } from 'react';
import { useMe } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { fmtTime, humanize } from '@/lib/format';
import { Chips, DateField, Input, MultiSelect, Select } from './index';
import { FormSheet } from './forms';

const SLOTS = Array.from({ length: 48 }, (_, i) => { const value = `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`; return { value, label: fmtTime(new Date(2000, 0, 1, Math.floor(i / 2), i % 2 ? 30 : 0)) }; });

export function MeetingForm({ day, onClose, onDone }: { day: string; onClose: () => void; onDone: () => void }) {
  const me = useMe();
  const users = useApi<any[]>('/api/users');
  const [f, set] = useState({ title: '', description: '', date: day, time: '10:00', duration: '60', type: 'remote', location: '', meetingLink: '', guestIds: [] as string[] });
  const up = (p: Partial<typeof f>) => set({ ...f, ...p });
  return (
    <FormSheet title="New meeting" submit="Schedule" disabled={!f.title.trim()} onClose={onClose} onSubmit={async () => {
      if (f.meetingLink && !/^https?:\/\//i.test(f.meetingLink.trim())) throw new Error('The meeting link should start with https://');
      // send this phone's UTC offset, so the time is right whatever time zone the server runs in
      const off = -new Date(`${f.date}T${f.time}:00`).getTimezoneOffset();
      const zone = `${off < 0 ? '-' : '+'}${String(Math.floor(Math.abs(off) / 60)).padStart(2, '0')}:${String(Math.abs(off) % 60).padStart(2, '0')}`;
      await send('POST', '/api/calendar', { ...f, title: f.title.trim(), meetingLink: f.meetingLink.trim() || undefined, time: `${f.time}:00${zone}`, isAllDay: f.duration === 'all', location: f.type === 'remote' ? '' : f.location });
      onDone();
    }}>
      <Input label="Title" value={f.title} onChangeText={title => up({ title })} />
      <DateField label="Date" value={f.date} onChange={date => up({ date })} />
      <Select label="Length" value={f.duration} onChange={duration => up({ duration })} options={[['15', '15 minutes'], ['30', '30 minutes'], ['45', '45 minutes'], ['60', '1 hour'], ['90', '1.5 hours'], ['120', '2 hours'], ['all', 'All day']].map(([value, label]) => ({ value, label }))} />
      {f.duration !== 'all' && <Select label="Starts at" value={f.time} options={SLOTS} onChange={time => up({ time })} />}
      <Chips value={f.type} onChange={type => up({ type })} options={[{ value: 'remote', label: 'Video call' }, { value: 'office', label: 'In person' }]} />
      {f.type === 'remote' ? <Input label="Meeting link (leave blank for a new Google Meet)" value={f.meetingLink} onChangeText={meetingLink => up({ meetingLink })} autoCapitalize="none" /> : <Input label="Location" value={f.location} onChangeText={location => up({ location })} placeholder="Office" />}
      <MultiSelect label="Guests" values={f.guestIds} options={(users.data || []).filter(u => u.id !== me.id).map(u => ({ value: u.id, label: u.name || u.email, hint: humanize(u.role) }))} onChange={guestIds => up({ guestIds })} placeholder="No one yet" />
      <Input label="Description" multiline value={f.description} onChangeText={description => up({ description })} />
    </FormSheet>
  );
}
