import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const REPORT_REASONS: Record<string, string> = { HARASSMENT: 'Harassment or bullying', HATE: 'Hate or discrimination', SEXUAL: 'Sexual content', THREAT: 'Threat or violence', SPAM: 'Spam or scam', OTHER: 'Something else' };
export const plain = (s: string) => s.replace(/@\[([^\]]+)\]\(user:[^)]+\)/g, '@$1');
export const isAnnouncement = (ch: any) => ch?.id === 'sys-announcements' || /announcement|broadcast/i.test(ch?.name || '');
export const channelName = (ch: any, meId: string) => (ch.type === 'DIRECT' ? ch.members.find((m: any) => m.id !== meId)?.name || 'Direct message' : ch.name || 'Group');
/** "Hello @Isha", or what was attached when there is no text. */
export const preview = (last: any) => plain(last.content || '').replace(/\s+/g, ' ').trim() || (last.hasAttachments ? 'Sent an attachment' : '');

// Read state is kept on the phone, as the web app keeps it in the browser: the server doesn't store it.
type Seen = { since: string; at: Record<string, string> };
let seen: Seen | null = null;
let owner = '';
const watchers = new Set<() => void>();
const changed = (next: Seen | null) => { seen = next; watchers.forEach(fn => fn()); };
const watch = (fn: () => void) => { watchers.add(fn); return () => { watchers.delete(fn); }; };

/** Loads one person's read state. The first time, everything already there counts as read. */
export async function loadSeen(meId: string) {
  if (owner === meId && seen) return;
  owner = meId; changed(null);
  const saved = await AsyncStorage.getItem(`chat_seen_${meId}`).catch(() => null);
  if (owner !== meId) return;
  const next: Seen = saved ? JSON.parse(saved) : { since: new Date().toISOString(), at: {} };
  if (!saved) AsyncStorage.setItem(`chat_seen_${meId}`, JSON.stringify(next)).catch(() => {});
  changed(next);
}
export function markSeen(channelId: string, at: string) {
  if (!seen || at <= (seen.at[channelId] || '')) return;
  changed({ ...seen, at: { ...seen.at, [channelId]: at } });
  AsyncStorage.setItem(`chat_seen_${owner}`, JSON.stringify(seen)).catch(() => {});
}
export const useSeen = () => useSyncExternalStore(watch, () => seen, () => seen);
export const isUnread = (ch: any, meId: string, s: Seen | null) => {
  const last = ch.lastMessage;
  return !!s && !!last && last.senderId !== meId && last.createdAt > (s.at[ch.id] || s.since);
};
