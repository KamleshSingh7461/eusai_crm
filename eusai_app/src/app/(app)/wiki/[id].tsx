import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { fmtDate } from '@/lib/format';
import { attempt, Button, confirm, Input, Screen, T, Wrap } from '@/ui';
import { Markdown } from '@/ui/Markdown';

export default function Wiki() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { access } = useAuth();
  const me = useMe();
  const q = useApi(`/api/wiki?id=${id}`);
  const [draft, setDraft] = useState<{ title: string; content: string } | null>(null);
  const p = q.data;
  const canEdit = p && !access.readOnly && (p.authorId === me.id || access.lead);
  if (draft) return <Screen>
    <Input label="Title" value={draft.title} onChangeText={title => setDraft({ ...draft, title })} />
    <Input label="Content" multiline value={draft.content} onChangeText={content => setDraft({ ...draft, content })} style={{ minHeight: 320 }} />
    <Button title="Save" disabled={!draft.title.trim()} onPress={() => attempt(() => send('PUT', '/api/wiki', { id, ...draft })).then(async ok => { if (ok) { await q.reload(); setDraft(null); } })} />
    <Button kind="plain" title="Cancel" onPress={() => setDraft(null)} />
  </Screen>;
  return <Screen q={q}>{p && <>
    <T v="title">{p.title}</T><T v="small">{p.author?.name} · {p.project?.name || p.space?.name} · Updated {fmtDate(p.updatedAt)}</T>
    {p.content ? <Markdown text={p.content} /> : <T v="sub">This page is empty.</T>}
    {canEdit && <Wrap><Button title="Edit" onPress={() => setDraft({ title: p.title, content: p.content })} /><Button kind="danger" title="Delete" onPress={() => confirm('Delete this page?', "This can't be undone.", 'Delete', () => attempt(() => send('DELETE', '/api/wiki', { id })).then(ok => { if (ok) router.back(); }))} /></Wrap>}
  </>}</Screen>;
}
