import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { send } from '@/lib/api';
import { channelName, isAnnouncement, isUnread, preview, useSeen } from '@/lib/chat';
import { useApi } from '@/lib/useApi';
import { humanize, shortTime } from '@/lib/format';
import { attempt, Avatar, Button, c, Chips, Empty, Group, hueFor, Icon, Input, MultiSelect, Notice, PersonItem, Row, Search, Sheet, T } from '@/ui';
import { Skeleton, tick } from '@/ui/brand';
import { SOLID } from '@/ui/theme';
import { DOCK } from '@/ui/Dock';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FormSheet } from '@/ui/forms';

export default function Messages() {
  const { access } = useAuth();
  const me = useMe();
  const insets = useSafeAreaInsets();
  const q = useApi('/api/chat/channels', 15000);
  const users = useApi<any[]>('/api/users');
  const seen = useSeen();
  const [pulling, setPulling] = useState(false);
  const unread = (q.data?.channels || []).filter((ch: any) => isUnread(ch, me.id, seen)).length;
  const [text, setText] = useState('');
  const [kind, setKind] = useState('all');
  const [mode, setMode] = useState<'new' | 'group' | null>(null);
  const [find, setFind] = useState('');
  const others = (users.data || []).filter(u => u.id !== me.id);
  const list = (q.data?.channels || [])
    .filter((ch: any) => (kind === 'all' || (kind === 'unread' ? isUnread(ch, me.id, seen) : (kind === 'direct') === (ch.type === 'DIRECT'))) && channelName(ch, me.id).toLowerCase().includes(text.toLowerCase()))
    .sort((a: any, b: any) => (b.lastMessage?.createdAt || '').localeCompare(a.lastMessage?.createdAt || ''));
  const direct = (id: string) => attempt(async () => { const ch = await send('POST', '/api/chat/direct', { recipientId: id }); setMode(null); router.push(`/chat/${ch.id}`); });
  const pull = async () => { setPulling(true); await q.reload(); setPulling(false); };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 10, gap: 10 }}>
        <Search value={text} onChange={setText} placeholder="Search conversations" />
        <Chips value={kind} onChange={setKind} options={[{ value: 'all', label: 'All' }, { value: 'unread', label: unread ? `Unread ${unread}` : 'Unread' }, { value: 'direct', label: 'Direct' }, { value: 'groups', label: 'Groups' }]} />
        {!!q.error && <Notice color={c.red} text={q.error} action="Try again" onPress={q.reload} />}
      </View>
      {q.loading ? <View style={{ paddingHorizontal: 20 }}><Skeleton /></View> : (
        <FlatList data={list} keyExtractor={ch => ch.id} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: DOCK + insets.bottom + 90, width: '100%', maxWidth: 760, alignSelf: 'center' }}
          refreshControl={<RefreshControl refreshing={pulling} tintColor={c.accent} colors={[c.brand]} onRefresh={pull} />}
          ItemSeparatorComponent={Line} renderItem={({ item }) => <Conversation ch={item} meId={me.id} unread={isUnread(item, me.id, seen)} />}
          ListEmptyComponent={q.data ? <Empty icon="chatbubbles-outline" text={text ? 'No conversation matches that.' : kind === 'unread' ? "You've read everything." : 'No conversations yet.'} /> : undefined} />
      )}
      {!access.readOnly && <Pressable accessibilityRole="button" accessibilityLabel="New message" onPress={() => { tick(); setMode('new'); }} style={({ pressed }) => ({ position: 'absolute', right: 20, bottom: DOCK + insets.bottom + 18, width: 56, height: 56, borderRadius: 28, backgroundColor: SOLID.green, opacity: pressed ? 0.85 : 1, alignItems: 'center', justifyContent: 'center' })}><Icon name="create" size={22} color="#fff" /></Pressable>}
      <Sheet open={mode === 'new'} title="New message" onClose={() => setMode(null)}>
        {access.manager && <Button kind="plain" icon="people-outline" title="Create a group" onPress={() => setMode('group')} />}
        <Search value={find} onChange={setFind} placeholder="Search people" />
        <Group>{others.filter(u => `${u.name} ${u.email}`.toLowerCase().includes(find.toLowerCase())).slice(0, 60).map(u => <PersonItem key={u.id} p={u} sub={humanize(u.role)} onPress={() => direct(u.id)} />)}</Group>
      </Sheet>
      {mode === 'group' && <GroupForm people={others.map(u => ({ value: u.id, label: u.name || u.email, hint: humanize(u.role) }))} onClose={() => setMode(null)} />}
    </View>
  );
}

const Line = () => <View style={{ height: 1, backgroundColor: c.line, marginLeft: 82, marginRight: 20 }} />;

/** One line of name and time, one line of the newest message. */
function Conversation({ ch, meId, unread }: { ch: any; meId: string; unread: boolean }) {
  const last = ch.lastMessage;
  const name = channelName(ch, meId);
  const other = ch.type === 'DIRECT' ? ch.members.find((m: any) => m.id !== meId) : null;
  const who = !last ? '' : last.senderId === meId ? 'You: ' : other ? '' : `${(last.senderName || '').split(' ')[0]}: `;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name}${unread ? ', unread' : ''}. ${last ? who + preview(last) : 'No messages yet'}`} onPress={() => router.push(`/chat/${ch.id}`)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, height: 74, backgroundColor: pressed ? c.card : 'transparent' })}>
      {other ? <Avatar name={name} image={other.image} size={48} /> : <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: isAnnouncement(ch) ? SOLID.amber : hueFor(name), alignItems: 'center', justifyContent: 'center' }}><Icon name={isAnnouncement(ch) ? 'megaphone' : 'people'} size={22} color="#fff" /></View>}
      <View style={{ flex: 1, gap: 3 }}>
        <Row><T numberOfLines={1} style={{ flex: 1, fontWeight: '600' }}>{name}</T>{last && <T v="small" color={unread ? c.green : undefined}>{shortTime(last.createdAt)}</T>}</Row>
        <Row><T v="sub" numberOfLines={1} color={unread ? c.text : undefined} style={{ flex: 1, fontWeight: unread ? '500' : '400' }}>{last ? who + preview(last) : 'No messages yet'}</T>{unread && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.green }} />}</Row>
      </View>
    </Pressable>
  );
}

function GroupForm({ people, onClose }: { people: any[]; onClose: () => void }) {
  const [f, set] = useState({ name: '', description: '', memberIds: [] as string[] });
  return <FormSheet title="New group" submit="Create group" disabled={!f.name.trim() || !f.memberIds.length} onClose={onClose} onSubmit={async () => { const ch = await send('POST', '/api/chat/channels', { ...f, type: 'PRIVATE' }); router.push(`/chat/${ch.id}`); }}>
    <Input label="Name" value={f.name} onChangeText={name => set({ ...f, name })} /><Input label="Description" value={f.description} onChangeText={description => set({ ...f, description })} />
    <MultiSelect label="Members" values={f.memberIds} options={people} onChange={memberIds => set({ ...f, memberIds })} />
  </FormSheet>;
}
