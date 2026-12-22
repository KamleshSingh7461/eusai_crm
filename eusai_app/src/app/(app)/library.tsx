import { useState } from 'react';
import { router } from 'expo-router';
import { useApi } from '@/lib/useApi';
import { fmtDate } from '@/lib/format';
import { openLink } from '@/lib/pick';
import { c, Chevron, Chips, Empty, Group, ModuleIcon, Item, Screen, Search } from '@/ui';

export default function Library() {
  const docs = useApi<any[]>('/api/documents?limit=200');
  const pages = useApi<any[]>('/api/wiki?limit=200');
  const [tab, setTab] = useState('files');
  const [text, setText] = useState('');
  const q = tab === 'files' ? docs : pages;
  const list = (q.data || []).filter(x => (x.name || x.title).toLowerCase().includes(text.toLowerCase()));
  return <Screen q={q}>
    <Chips value={tab} onChange={setTab} options={[{ value: 'files', label: 'Files' }, { value: 'pages', label: 'Pages' }]} />
    <Search value={text} onChange={setText} placeholder="Search the library" />
    {list.length > 0 && <Group>{list.map(x => tab === 'files' ? <Item key={x.id} title={x.name} sub={`${x.type} · ${x.size} · ${fmtDate(x.createdAt)}`} left={<ModuleIcon icon="document-attach" color={c.blue} />} right={<Chevron />} onPress={() => openLink(x.url)} /> : <Item key={x.id} title={x.title} sub={`${x.project?.name || x.space?.name || 'General'} · Updated ${fmtDate(x.updatedAt)}`} left={<ModuleIcon icon="document-text" color={c.violet} />} right={<Chevron />} onPress={() => router.push(`/wiki/${x.id}`)} />)}</Group>}
    {!list.length && <Empty text={tab === 'files' ? 'No files. Add them from a project.' : 'No pages. Add them from a project or department.'} />}
  </Screen>;
}
