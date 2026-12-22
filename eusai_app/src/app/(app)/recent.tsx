import { useState } from 'react';
import { router } from 'expo-router';
import { useApi } from '@/lib/useApi';
import { ago } from '@/lib/format';
import { Badge, c, Chips, Empty, Group, ModuleIcon, Item, Screen } from '@/ui';

export default function Recent() {
  const q = useApi<any[]>('/api/recent');
  const [type, setType] = useState('all');
  const list = (q.data || []).filter(i => type === 'all' || i.type === type);
  return <Screen q={q}>
    <Chips value={type} onChange={setType} options={[{ value: 'all', label: 'All' }, { value: 'project', label: 'Projects' }, { value: 'space', label: 'Departments' }, { value: 'task', label: 'Tasks' }]} />
    {list.length > 0 && <Group>{list.map(i => <Item key={i.type + i.id} title={i.title} sub={`${i.space} · ${ago(i.updatedAt)}`} left={<ModuleIcon icon={i.type === 'project' ? 'briefcase' : i.type === 'space' ? 'business' : 'checkbox'} color={i.type === 'project' ? c.blue : i.type === 'space' ? c.accent : c.violet} />} right={<Badge value={i.status} />} onPress={() => router.push(`/${i.type}/${i.id}` as any)} />)}</Group>}
    {!list.length && <Empty text="Nothing recent." />}
  </Screen>;
}
