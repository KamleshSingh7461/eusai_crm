import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { send } from '@/lib/api';
import { c, Card, Chevron, Group, IconButton, Input, Item, Row, Screen, Seal, T } from '@/ui';
import { Markdown } from '@/ui/Markdown';

const IDEAS = ['What needs my attention today?', 'Which tasks are overdue?', 'Summarise my week'];
export default function Assistant() {
  const [log, setLog] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const ask = async (message: string) => {
    if (!message.trim() || busy) return;
    setText(''); setBusy(true); setLog(l => [...l, { role: 'user', content: message }]);
    let content: string;
    try { content = (await send('POST', '/api/gemini/chat', { message, history: log })).reply; } catch (e: any) { content = e.body?.reply || e.message; }
    setLog(l => [...l, { role: 'assistant', content }]); setBusy(false);
  };
  return <Screen footer={<View style={{ padding: 10, borderTopWidth: 1, borderColor: c.line }}><Row><View style={{ flex: 1 }}><Input placeholder="Ask about your work" value={text} onChangeText={setText} onSubmitEditing={() => ask(text)} /></View><IconButton icon="send" label="Send" color={c.accent} onPress={() => ask(text)} /></Row></View>}>
    {!log.length && <><View style={{ alignItems: 'center', gap: 14, paddingVertical: 36 }}><Seal size={112} /><T v="display">What do you need?</T><T v="sub">Ask about your tasks, reports and projects.</T></View><Group>{IDEAS.map(v => <Item key={v} title={v} right={<Chevron />} onPress={() => ask(v)} />)}</Group></>}
    {log.map((m, i) => <Card key={i} style={m.role === 'user' ? { backgroundColor: c.brand, alignSelf: 'flex-end', maxWidth: '88%', borderTopWidth: 0, borderRadius: 20, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10 } : undefined}>{m.role === 'user' ? <T>{m.content}</T> : <Markdown text={m.content} />}</Card>)}
    {busy && <ActivityIndicator color={c.accent} />}
  </Screen>;
}
