import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { useApi } from '@/lib/useApi';
import { Badge, c, Empty, Group, Item, PersonItem, Screen, Search as SearchBox, Section, T } from '@/ui';

export default function Search() {
  const { access } = useAuth();
  const me = useMe();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => { const t = setTimeout(() => setTerm(text.trim()), 300); return () => clearTimeout(t); }, [text]);
  const q = useApi(term.length > 1 ? `/api/search?q=${encodeURIComponent(term)}` : null);
  const groups: [string, any[], (x: any) => string][] = q.data ? [['Projects', q.data.projects, x => `/project/${x.id}`], ['Tasks', q.data.tasks, x => `/task/${x.id}`], ['Milestones', q.data.milestones, () => '/milestones'], ['Universities', q.data.universities, () => '/universities']] : [];
  const none = q.data && !q.data.people.length && groups.every(g => !g[1].length);
  return <Screen>
    <SearchBox autoFocus value={text} onChange={setText} placeholder="Projects, tasks, people" />
    {!!q.error && <T v="sub" color={c.red}>{q.error}</T>}
    {term.length < 2 ? <Empty icon="search" text="Type at least two letters." /> : none && <Empty text={`Nothing found for “${term}”.`} />}
    {groups.map(([title, items, to]) => items.length > 0 && <Section key={title} title={title}><Group>{items.map(x => <Item key={x.id} title={x.name || x.title} right={<Badge value={x.status} />} onPress={() => router.push(to(x) as any)} />)}</Group></Section>)}
    {q.data?.people.length > 0 && <Section title="People"><Group>{q.data.people.map((p: any) => <PersonItem key={p.id} p={p} onPress={access.viewsAll || p.id === me.id ? () => router.push(p.id === me.id ? '/profile' : `/person/${p.id}`) : undefined} />)}</Group></Section>}
  </Screen>;
}
