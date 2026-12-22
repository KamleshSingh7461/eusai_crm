import { useEffect, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMe } from '@/lib/auth';
import { ago } from '@/lib/format';
import { attempt, Button, Card, confirm, Empty, Fab, Input, Screen, Search, Sheet, T } from '@/ui';

interface Note { id: string; title: string; content: string; updatedAt: string }

// Notes stay on this device, as they do in the web app. They are kept separately for each person who signs in.
export default function Notes() {
  const key = `eusai_notes_${useMe().id}`;
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [text, setText] = useState('');
  const [open, setOpen] = useState<Note | null>(null);
  useEffect(() => { AsyncStorage.getItem(key).then(v => setNotes(v ? JSON.parse(v) : [])).catch(() => setNotes([])); }, [key]);
  const store = (next: Note[]) => attempt(async () => { await AsyncStorage.setItem(key, JSON.stringify(next)); setNotes(next); });
  const save = async () => { if (open && (await store([{ ...open, updatedAt: new Date().toISOString() }, ...(notes || []).filter(n => n.id !== open.id)]))) setOpen(null); };
  const list = (notes || []).filter(n => `${n.title} ${n.content}`.toLowerCase().includes(text.toLowerCase()));
  return <View style={{ flex: 1 }}><Screen>
    <T v="small">Notes are kept on this phone only.</T><Search value={text} onChange={setText} placeholder="Search notes" />
    {list.map(n => <Card key={n.id} onPress={() => setOpen(n)}><T style={{ fontWeight: '600' }}>{n.title.trim() || 'Untitled note'}</T><T v="sub" numberOfLines={2}>{n.content}</T><T v="small">{ago(n.updatedAt)}</T></Card>)}
    {notes && !list.length && <Empty text="No notes here." />}
  </Screen>{notes && <Fab label="New note" onPress={() => setOpen({ id: String(Date.now()), title: '', content: '', updatedAt: '' })} />}
    {open && <Sheet open title="Note" onClose={() => (open.title || open.content ? save() : setOpen(null))}><Input label="Title" value={open.title} onChangeText={title => setOpen({ ...open, title })} /><Input label="Note" multiline value={open.content} onChangeText={content => setOpen({ ...open, content })} style={{ minHeight: 260 }} /><Button title="Save" onPress={save} />{!!open.updatedAt && <Button kind="danger" title="Delete" onPress={() => confirm('Delete this note?', "This can't be undone.", 'Delete', () => { store((notes || []).filter(n => n.id !== open.id)); setOpen(null); })} />}</Sheet>}
  </View>;
}
