import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMe } from '@/lib/auth';
import { send } from '@/lib/api';
import { channelName, isAnnouncement, loadSeen, markSeen, plain, REPORT_REASONS, useSeen } from '@/lib/chat';
import { useApi } from '@/lib/useApi';
import { ageMs, dayKey, dayName, fmtTime, plural } from '@/lib/format';
import { openLink, pickAndUpload, type Uploaded } from '@/lib/pick';
import { attempt, Avatar, Button, c, confirm, Empty, hueFor, Icon, IconButton, ModuleIcon, Img, PersonRow, Row, Sheet, T, toast, Wrap, type IconName } from '@/ui';
import { BottomSheet } from '@/ui/BottomSheet';
import { tick } from '@/ui/brand';
import { font, SOLID } from '@/ui/theme';

const EMOJI = ['👍', '❤️', '😂', '🎉', '😮', '🙏'];
type Draft = { key: string; content: string; files: Uploaded[]; createdAt: string; failed?: boolean };

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Conversation key={id} id={id} />;
}

function Conversation({ id }: { id: string }) {
  const me = useMe();
  const insets = useSafeAreaInsets();
  const [limit, setLimit] = useState(50);
  const q = useApi(`/api/chat/messages?channelId=${id}&limit=${limit}`, 4000, true);
  const channels = useApi('/api/chat/channels');
  const blocks = useApi('/api/chat/blocks');
  const seen = useSeen();
  const [text, setText] = useState('');
  const [files, setFiles] = useState<Uploaded[]>([]);
  const [mentions, setMentions] = useState<{ id: string; name: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [picked, setPicked] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [members, setMembers] = useState(false);
  const [reporting, setReporting] = useState<any>(null);
  const [attaching, setAttaching] = useState(false);
  const next = useRef<(() => void) | null>(null);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const run = () => { next.current?.(); next.current = null; };

  const ch = channels.data?.channels.find((x: any) => x.id === id);
  const people: any[] = useMemo(() => ch?.members || [], [ch]);
  const other = ch?.type === 'DIRECT' ? people.find(m => m.id !== me.id) : null;
  const canPost = me.role !== 'MANAGEMENT' && (!isAnnouncement(ch) || ['DIRECTOR', 'MANAGER'].includes(me.role));
  const names = useMemo(() => new Map<string, string>(people.map(m => [m.id, m.name])), [people]);
  // newest first, because the list is drawn from the bottom up
  const rows = useMemo(() => [
    ...drafts.map(d => ({ id: d.key, content: d.content, attachments: d.files, createdAt: d.createdAt, senderId: me.id, draft: d })).reverse(),
    ...[...(q.data?.messages || [])].reverse(),
  ] as any[], [q.data, drafts, me.id]);

  const newest = q.data?.messages.at(-1)?.createdAt;
  useEffect(() => { loadSeen(me.id); }, [me.id]);
  useEffect(() => { if (newest && seen) markSeen(id, newest); }, [id, newest, seen]);

  const reload = q.reload;
  const deliver = async (d: Draft) => {
    setDrafts(x => [...x.filter(y => y.key !== d.key), { ...d, failed: false }]);
    try {
      const sent = await send('POST', '/api/chat/messages', { channelId: id, content: d.content, attachments: d.files });
      // a department's channel is only created by its first message
      if (sent.channelId !== id) return router.setParams({ id: sent.channelId });
      await reload();
      setDrafts(x => x.filter(y => y.key !== d.key));
    } catch { setDrafts(x => x.map(y => (y.key === d.key ? { ...y, failed: true } : y))); }
  };
  const submit = async () => {
    const body = text.trim();
    if (uploading || (!body && !files.length)) return;
    tick();
    if (editing) {
      if (await attempt(() => send('PATCH', `/api/chat/messages/${editing.id}`, { content: body }))) { setEditing(null); setText(''); reload(); }
      return;
    }
    // the server notifies people from this @[name](user:id) form
    const content = mentions.reduce((s, m) => s.split(`@${m.name}`).join(`@[${m.name}](user:${m.id})`), body);
    const now = new Date();
    setText(''); setFiles([]); setMentions([]);
    deliver({ key: `draft-${now.getTime()}`, content, files, createdAt: now.toISOString() });
  };
  const attach = async (photo: boolean) => { setUploading(true); await attempt(async () => { const f = await pickAndUpload(photo); if (f) setFiles(x => [...x, f]); }); setUploading(false); };
  const react = useCallback((m: any, emoji: string) => { tick(); attempt(() => send('POST', `/api/chat/messages/${m.id}/reactions`, { emoji })).then(reload); }, [reload]);
  const isBlocked = (who?: string) => !!blocks.data?.blocked.some((b: any) => b.id === who);
  const setBlocked = (p: { id: string; name?: string }, block: boolean) => attempt(async () => {
    await send(block ? 'POST' : 'DELETE', '/api/chat/blocks', { userId: p.id });
    await Promise.all([blocks.reload(), reload()]);
    toast(block ? `${p.name || 'Person'} is blocked` : `${p.name || 'Person'} is unblocked`);
  });
  const askBlock = (p: { id: string; name?: string }) => confirm(`Block ${p.name || 'this person'}?`, "You won't be able to message each other, and their messages in groups will be hidden from you. Announcements still show. They aren't told.", 'Block', () => setBlocked(p, true));
  const report = (reason: string) => { const m = reporting; setReporting(null); attempt(async () => { await send('POST', '/api/chat/reports', { messageId: m.id, reason }); toast('Reported. A Director will review it.'); }); };
  const hold = useCallback((m: any) => { tick(); setPicked(m); }, []);

  // typing "@is" offers matching people above the message box
  const typed = /(?:^|\s)@([^@\n]{0,30})$/.exec(text)?.[1];
  const offers = typed === undefined || editing ? [] : people.filter(m => m.id !== me.id && m.name && !mentions.some(x => text.endsWith(`@${x.name} `)) && m.name.toLowerCase().includes(typed.toLowerCase())).slice(0, 5);
  const mention = (m: any) => { setMentions(x => [...x.filter(y => y.id !== m.id), { id: m.id, name: m.name }]); setText(t => `${t.slice(0, t.length - (typed?.length || 0))}${m.name} `); };
  // the server allows changes to your own message for one minute
  const editable = picked && picked.senderId === me.id && ageMs(picked.createdAt) < 60000;
  const title = ch ? channelName(ch, me.id) : 'Messages';
  const ready = !!text.trim() || files.length > 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={insets.top + 44}>
      <Stack.Screen options={{ title, headerTitleAlign: 'left', headerTitle: () => (
        <Pressable accessibilityRole="button" accessibilityLabel={`${title}. See members`} onPress={() => setMembers(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 270 }}>
          {other ? <Avatar name={title} image={other.image} size={34} /> : <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: isAnnouncement(ch) ? SOLID.amber : hueFor(title), alignItems: 'center', justifyContent: 'center' }}><Icon name={isAnnouncement(ch) ? 'megaphone' : 'people'} size={17} color="#fff" /></View>}
          <View style={{ flexShrink: 1 }}><T numberOfLines={1} style={{ fontWeight: '600' }}>{title}</T>{!!ch && <T v="small" numberOfLines={1}>{other ? ROLE(other.role) : plural(people.length, 'member')}</T>}</View>
        </Pressable>
      ) }} />
      {!!q.error && <T v="sub" color={c.red} style={{ paddingHorizontal: 16, paddingVertical: 8 }}>{q.error}</T>}
      {q.loading ? <ActivityIndicator color={c.accent} style={{ flex: 1 }} /> : !rows.length ? <View style={{ flex: 1, justifyContent: 'center' }}><Empty icon="chatbubble-ellipses-outline" text="No messages yet. Say hello." /></View> : (
        <FlatList inverted data={rows} keyExtractor={m => m.id} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 12, width: '100%', maxWidth: 760, alignSelf: 'center' }} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled"
          initialNumToRender={20} maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: 80 }}
          onEndReachedThreshold={0.4} onEndReached={() => { if (q.data?.hasMore && q.data.messages.length >= limit) setLimit(l => Math.min(500, l + 50)); }}
          ListFooterComponent={q.data?.hasMore && limit < 500 ? <ActivityIndicator color={c.dim} style={{ padding: 16 }} /> : undefined}
          renderItem={({ item: m, index }) => {
            const older = rows[index + 1], newer = rows[index - 1];
            const near = (a: any, b: any) => !!a && !!b && a.senderId === b.senderId && dayKey(new Date(a.createdAt)) === dayKey(new Date(b.createdAt)) && Math.abs(+new Date(a.createdAt) - +new Date(b.createdAt)) < 300000;
            return <Bubble m={m} mine={m.senderId === me.id} meId={me.id} group={!other} first={!near(m, older)} last={!near(m, newer)}
              day={!older || dayKey(new Date(older.createdAt)) !== dayKey(new Date(m.createdAt)) ? dayName(m.createdAt) : ''} names={names} onHold={hold} onReact={react} onRetry={deliver} />;
          }} />
      )}

      <View style={{ backgroundColor: c.bg, paddingHorizontal: 10, paddingTop: 8, paddingBottom: Math.max(10, insets.bottom), gap: 8 }}>
        {other && isBlocked(other.id) ? <Row style={{ justifyContent: 'space-between', paddingHorizontal: 10 }}><T v="sub" style={{ flex: 1 }}>You blocked {other.name}.</T><Button small kind="plain" title="Unblock" onPress={() => setBlocked(other, false)} /></Row> : !canPost ? <T v="sub" style={{ textAlign: 'center', paddingVertical: 8 }}>{me.role === 'MANAGEMENT' ? 'Your role is read-only.' : 'Only Directors and Managers can post announcements.'}</T> : <>
          {offers.length > 0 && <View style={{ backgroundColor: c.card, borderRadius: 14, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>{offers.map(m => <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={`Mention ${m.name}`} onPress={() => mention(m)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: pressed ? c.raised : 'transparent' })}><Avatar name={m.name} image={m.image} size={28} /><T v="sub" color={c.text}>{m.name}</T></Pressable>)}</View>}
          {editing && <Row style={{ paddingLeft: 8 }}><Icon name="create" size={16} color={c.accent} /><T v="sub" style={{ flex: 1 }}>Editing your message</T><IconButton icon="close" label="Stop editing" onPress={() => { setEditing(null); setText(''); }} /></Row>}
          {files.length > 0 && <Wrap>{files.map((f, i) => <Button small key={f.url} kind="plain" icon="close" title={f.name.slice(0, 24)} onPress={() => setFiles(files.filter((_, n) => n !== i))} />)}</Wrap>}
          <Row style={{ alignItems: 'flex-end', gap: 8 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 22 }}>
              {!editing && <Pressable accessibilityRole="button" accessibilityLabel="Attach or mention" onPress={() => setAttaching(true)} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>{uploading ? <ActivityIndicator size="small" color={c.accent} /> : <Icon name="add" size={22} color={c.sub} />}</Pressable>}
              <TextInput ref={input} accessibilityLabel="Message" placeholder="Message" placeholderTextColor={c.dim} selectionColor={c.accent} value={text} onChangeText={setText} multiline style={[{ flex: 1, color: c.text, fontSize: 15, lineHeight: 20, fontFamily: font(), minHeight: 42, maxHeight: 120, paddingTop: 11, paddingBottom: 11, paddingLeft: editing ? 16 : 0, paddingRight: 14, textAlignVertical: 'center' }, Platform.OS === 'web' ? ({ outlineStyle: 'none', height: 42 } as any) : null]} />
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Send" accessibilityState={{ disabled: !ready }} disabled={!ready || uploading} onPress={submit} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: ready ? c.brand : c.raised, opacity: pressed ? 0.8 : 1, alignItems: 'center', justifyContent: 'center' })}><Icon name="send" size={19} color={ready ? '#fff' : c.dim} /></Pressable>
          </Row>
        </>}
      </View>

      <BottomSheet open={attaching} onClose={() => setAttaching(false)} onClosed={run}>
        <Action icon="image" label="Photo" onPress={() => { next.current = () => attach(true); setAttaching(false); }} />
        <Action icon="attach" label="File" onPress={() => { next.current = () => attach(false); setAttaching(false); }} />
        {!other && <Action icon="at" label="Mention someone" onPress={() => { next.current = () => { setText(t => `${t}${t && !/\s$/.test(t) ? ' ' : ''}@`); input.current?.focus(); }; setAttaching(false); }} />}
      </BottomSheet>
      <BottomSheet open={!!picked} onClose={() => setPicked(null)} onClosed={run}>{picked && <>
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10 }}>{EMOJI.map(e => <Pressable key={e} accessibilityRole="button" accessibilityLabel={`React with ${e}`} onPress={() => { react(picked, e); setPicked(null); }} style={({ pressed }) => ({ width: 50, height: 50, borderRadius: 25, backgroundColor: pressed || picked.reactions?.[e]?.includes(me.id) ? c.brand : c.raised, alignItems: 'center', justifyContent: 'center' })}><T v="number">{e}</T></Pressable>)}</Row>
        {editable && <><Action icon="create" label="Edit" onPress={() => { const m = picked; next.current = () => { setEditing(m); setText(plain(m.content)); input.current?.focus(); }; setPicked(null); }} />
          <Action icon="trash-outline" label="Delete" color={c.red} onPress={() => { const m = picked; next.current = () => confirm('Delete this message?', "This can't be undone.", 'Delete', () => { attempt(() => send('DELETE', `/api/chat/messages/${m.id}`)).then(reload); }); setPicked(null); }} /></>}
        {picked.senderId !== me.id && <><Action icon="flag" label="Report message" color={c.red} onPress={() => { const m = picked; next.current = () => setReporting(m); setPicked(null); }} />
          {!isBlocked(picked.senderId) && <Action icon="ban" label={`Block ${picked.sender?.name || 'this person'}`} color={c.red} onPress={() => { const m = picked; next.current = () => askBlock({ id: m.senderId, name: m.sender?.name }); setPicked(null); }} />}</>}
      </>}</BottomSheet>
      <BottomSheet open={!!reporting} title="Why are you reporting this?" onClose={() => setReporting(null)}>
        {Object.entries(REPORT_REASONS).map(([value, label]) => <Pressable key={value} accessibilityRole="button" onPress={() => report(value)} style={({ pressed }) => ({ paddingHorizontal: 20, height: 52, justifyContent: 'center', backgroundColor: pressed ? c.raised : 'transparent' })}><T>{label}</T></Pressable>)}
        <T v="small" style={{ paddingHorizontal: 20, paddingTop: 8 }}>Directors see the message and that you reported it. The sender isn&apos;t told.</T>
      </BottomSheet>
      <Sheet open={members} title="Members" onClose={() => setMembers(false)}>{people.map(m => <PersonRow key={m.id} p={m} />)}{other && !!blocks.data && <Button kind={isBlocked(other.id) ? 'plain' : 'danger'} title={`${isBlocked(other.id) ? 'Unblock' : 'Block'} ${other.name}`} onPress={() => { setMembers(false); if (isBlocked(other.id)) setBlocked(other, false); else setTimeout(() => askBlock(other), 400); }} />}</Sheet>
    </KeyboardAvoidingView>
  );
}

const ROLE = (r?: string) => (r ? r.charAt(0) + r.slice(1).toLowerCase().replace('_', ' ') : '');
const Action = ({ icon, label, onPress, color = c.text }: { icon: IconName; label: string; onPress: () => void; color?: string }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, height: 56, backgroundColor: pressed ? c.raised : 'transparent' })}><ModuleIcon icon={icon} color={color === c.text ? undefined : color} size={36} /><T color={color}>{label}</T></Pressable>
);

interface BubbleProps { m: any; mine: boolean; meId: string; group: boolean; first: boolean; last: boolean; day: string; names: Map<string, string>; onHold: (m: any) => void; onReact: (m: any, e: string) => void; onRetry: (d: Draft) => void }
/** Messages sent close together form one block: the name is on the first, the picture and time on the last. */
const Bubble = memo(function Bubble({ m, mine, meId, group, first, last, day, names, onHold, onReact, onRetry }: BubbleProps) {
  const draft: Draft | undefined = m.draft;
  const reactions = Object.entries<string[]>(m.reactions || {});
  return <View style={{ paddingTop: first ? 10 : 2 }}>
    {!!day && <T v="small" style={{ textAlign: 'center', paddingTop: 8, paddingBottom: 12, fontWeight: '500' }}>{day}</T>}
    <View style={{ flexDirection: 'row', justifyContent: mine ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: 8 }}>
      {group && !mine && (last ? <Avatar name={m.sender?.name} image={m.sender?.image} size={28} /> : <View style={{ width: 28 }} />)}
      <View style={{ maxWidth: '78%', alignItems: mine ? 'flex-end' : 'flex-start' }}>
        {group && !mine && first && <T v="small" color={c.accent} style={{ fontWeight: '600', paddingLeft: 12, paddingBottom: 3 }}>{m.sender?.name}</T>}
        <Pressable onLongPress={draft ? undefined : () => onHold(m)} delayLongPress={260} accessibilityHint={draft ? undefined : 'Hold for reactions and options'} style={{ backgroundColor: mine ? c.brand : c.raised, opacity: draft && !draft.failed ? 0.7 : 1, borderRadius: 18, borderBottomRightRadius: mine && last ? 5 : 18, borderBottomLeftRadius: !mine && last ? 5 : 18, paddingHorizontal: 13, paddingVertical: 8, gap: 6 }}>
          {!!m.content && <T color={mine ? '#fff' : undefined}>{plain(m.content)}</T>}
          {(m.attachments || []).map((a: any, i: number) => /^image\//.test(a.type || '')
            ? <Pressable key={i} accessibilityRole="imagebutton" accessibilityLabel={`Open ${a.name}`} onPress={() => openLink(a.url)}><Img uri={a.url} style={{ width: 220, height: 160, borderRadius: 10, backgroundColor: c.card }} /></Pressable>
            : <Pressable key={i} accessibilityRole="link" onPress={() => openLink(a.url)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="document-text" size={18} color={mine ? '#fff' : c.accent} /><T v="sub" color={mine ? '#fff' : c.text} numberOfLines={1} style={{ flexShrink: 1, textDecorationLine: 'underline' }}>{a.name || 'Attachment'}</T></Pressable>)}
        </Pressable>
        {reactions.length > 0 && <Row style={{ gap: 4, marginTop: 4 }}>{reactions.map(([e, ids]) => <Pressable key={e} accessibilityRole="button" accessibilityLabel={`${e} from ${ids.map(x => names.get(x) || 'someone').join(', ')}`} hitSlop={6} onPress={() => onReact(m, e)} style={{ backgroundColor: c.card, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderColor: ids.includes(meId) ? c.accent : c.line }}><T v="small" color={c.text}>{e} {ids.length}</T></Pressable>)}</Row>}
        {draft?.failed ? <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onRetry(draft)}><T v="small" color={c.red} style={{ paddingTop: 3, fontWeight: '500' }}>Not sent. Tap to try again.</T></Pressable>
          : last && <T v="label" color={c.dim} style={{ paddingTop: 4, paddingHorizontal: 4 }}>{draft ? 'Sending' : fmtTime(m.createdAt)}</T>}
      </View>
    </View>
  </View>;
// a refresh every few seconds returns new objects for the same messages, so compare what is shown
}, (a, b) => a.m.id === b.m.id && a.m.content === b.m.content && a.m.draft === b.m.draft && a.first === b.first && a.last === b.last && a.day === b.day && a.group === b.group && a.names === b.names && a.onReact === b.onReact && JSON.stringify(a.m.reactions) === JSON.stringify(b.m.reactions));
