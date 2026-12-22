import { useState } from 'react';
import { router } from 'expo-router';
import { useApi } from '@/lib/useApi';
import { Avatar, Badge, c, Chips, Empty, Group, Item, Screen, Search, Select, T, Tiles } from '@/ui';

export default function EmployeeIds() {
  const q = useApi('/api/employees');
  const [text, setText] = useState('');
  const [company, setCompany] = useState('');
  const [filter, setFilter] = useState('all');
  const people: any[] = q.data?.employees || [];
  const test: Record<string, (e: any) => boolean> = { all: () => true, noid: e => !e.employeeCode && e.employmentStatus !== 'EXITED', ready: e => !e.card && !e.cardBlockers.length, card: e => !!e.card, exited: e => e.employmentStatus === 'EXITED' };
  const list = people.filter(e => test[filter](e) && (!company || (company === 'none' ? !e.company : e.company?.id === company)) && `${e.name || ''} ${e.email} ${e.employeeCode || ''} ${e.designation || ''}`.toLowerCase().includes(text.toLowerCase()));
  return (
    <Screen q={q}>
      <Tiles items={[{ label: 'With a card', value: people.filter(test.card).length, icon: 'id-card', color: c.green, note: `of ${people.length} people`, onPress: () => setFilter('card') }, { label: 'Ready for a card', value: people.filter(test.ready).length, icon: 'print', color: c.blue, onPress: () => setFilter('ready') }, { label: 'Without an ID', value: people.filter(test.noid).length, icon: 'alert-circle', color: c.amber, onPress: () => setFilter('noid') }, { label: 'Exited', value: people.filter(test.exited).length, icon: 'exit', color: c.grey, onPress: () => setFilter('exited') }]} />
      <Search value={text} onChange={setText} placeholder="Name, email or employee ID" />
      <Select label="Company" value={company} allowNone="All companies" onChange={setCompany} options={[...(q.data?.companies || []).map((x: any) => ({ value: x.id, label: x.legalName })), { value: 'none', label: 'No company set' }]} />
      <Chips value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'noid', label: 'No ID' }, { value: 'ready', label: 'Ready for card' }, { value: 'card', label: 'Has card' }, { value: 'exited', label: 'Exited' }]} />
      {list.length > 0 && <Group>{list.slice(0, 200).map(e => <Item key={e.id} title={e.name || e.email} sub={[e.employeeCode || 'No employee ID', e.designation].filter(Boolean).join(' · ')} left={<Avatar name={e.name || e.email} image={e.photoUrl || e.image} />} right={e.company ? <Badge label={e.company.code} color={c.accent} /> : undefined} onPress={() => router.push(`/employee/${e.id}`)} below={e.missing.length > 0 ? <T v="small" color={c.amber}>Missing: {e.missing.join(', ')}</T> : undefined} />)}</Group>}
      {!list.length && <Empty text="No people here." />}
    </Screen>
  );
}
