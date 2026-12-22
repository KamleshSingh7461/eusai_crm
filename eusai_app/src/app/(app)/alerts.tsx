import { send } from '@/lib/api';
import { openWebPath } from '@/lib/links';
import { useApi } from '@/lib/useApi';
import { ago } from '@/lib/format';
import { attempt, Button, c, confirm, Empty, Group, IconButton, ModuleIcon, Item, Screen, tone, Wrap, type IconName } from '@/ui';
import { View } from 'react-native';

const iconFor = (n: any): IconName => { const l = n.link || ''; return /task/.test(l) ? 'checkbox' : /milestone/.test(l) ? 'flag' : /inbox|messenger/.test(l) ? 'chatbubble' : /issue/.test(l) ? 'warning' : /report/.test(l) ? 'document-text' : /meeting/.test(l) ? 'videocam' : /project/.test(l) ? 'briefcase' : 'notifications'; };

export default function Alerts() {
  const q = useApi('/api/notifications', 30000);
  const list: any[] = q.data?.notifications || [];
  const act = (fn: () => Promise<unknown>) => attempt(fn).then(q.reload);
  return (
    <Screen q={q}>
      {list.length > 0 && <Wrap>{q.data.unreadCount > 0 && <Button kind="plain" title="Mark all as read" onPress={() => act(() => send('PATCH', '/api/notifications', { markAll: true }))} />}<Button kind="danger" title="Clear all" onPress={() => confirm('Clear all notifications?', "This can't be undone.", 'Clear', () => act(() => send('DELETE', '/api/notifications?clearAll=true')))} /></Wrap>}
      {list.length > 0 && <Group>{list.map(n => <View key={n.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}><Item title={n.title} sub={`${n.message}\n${ago(n.createdAt)}`} left={<ModuleIcon icon={iconFor(n)} color={n.isRead ? c.grey : tone(n.type) === c.grey ? c.accent : tone(n.type)} />} onPress={() => { if (!n.isRead) send('PATCH', '/api/notifications', { id: n.id }).then(q.reload).catch(() => {}); openWebPath(n.link); }} /></View>
        <IconButton icon="close" label={`Dismiss ${n.title}`} color={c.dim} onPress={() => act(() => send('DELETE', `/api/notifications?id=${n.id}`))} />
      </View>)}</Group>}
      {!list.length && <Empty icon="notifications-off-outline" text="You're all caught up." />}
    </Screen>
  );
}
