import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { isRunningInExpoGo } from 'expo';
import { api, send } from './api';
import { dayKey, fmtTime, toDate } from './format';
import { allDay, nextDeadlines, nextMeetings } from './schedule';

// Reminders are set on the phone itself, so they arrive without a connection and work in Expo Go.
// Push comes from the CRM server and needs an installed build (Expo Go can't receive it).
// The web build is only for checking screens, so none of this runs there.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- the module has no web version to import
const N: typeof import('expo-notifications') | null = Platform.OS === 'web' ? null : require('expo-notifications');
type Who = { id: string; reports: boolean };

export interface Prefs { meetings: boolean; lead: number; deadlines: boolean; report: boolean }
const DEFAULTS: Prefs = { meetings: true, lead: 15, deadlines: true, report: true };
const PREFS = 'reminder_prefs', PUSH = 'push_token';
export const loadPrefs = async (): Promise<Prefs> => ({ ...DEFAULTS, ...JSON.parse((await AsyncStorage.getItem(PREFS).catch(() => null)) || '{}') });
export const savePrefs = (p: Prefs) => AsyncStorage.setItem(PREFS, JSON.stringify(p));

export type Permission = 'on' | 'off' | 'ask' | 'web';
export async function permission(ask = false): Promise<Permission> {
  if (!N) return 'web';
  if (Platform.OS === 'android') await N.setNotificationChannelAsync('default', { name: 'EUSAI', importance: N.AndroidImportance.HIGH });
  let p = await N.getPermissionsAsync();
  if (ask && !p.granted && p.canAskAgain) p = await N.requestPermissionsAsync();
  return p.granted ? 'on' : p.canAskAgain ? 'ask' : 'off';
}

interface Note { key: string; at: Date; title: string; body: string; url: string }
let epoch = 0; // moves on at sign-out, so a sync that is still loading can't set reminders for the last person
let queue: Promise<unknown> = Promise.resolve();

/** Replaces one kind of reminder. iOS keeps at most 64 for an app, so each kind has a limit. */
async function replace(kind: string, notes: Note[], limit: number, mine: number) {
  const old = (await N!.getAllScheduledNotificationsAsync()).filter(n => n.identifier.startsWith(`${kind}:`));
  await Promise.all(old.map(n => N!.cancelScheduledNotificationAsync(n.identifier)));
  const due = notes.filter(n => n.at.getTime() > Date.now() + 5000).sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, limit);
  for (const n of due) {
    if (mine !== epoch) return;
    await N!.scheduleNotificationAsync({ identifier: `${kind}:${n.key}`, content: { title: n.title, body: n.body, data: { url: n.url }, sound: true }, trigger: { type: N!.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: 'default' } });
  }
}

const at9 = (d: Date, daysBefore: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysBefore, 9);

/** Sets reminders again from the latest schedule. A kind that can't be loaded keeps the reminders it has. */
export function syncReminders(who: Who) {
  const mine = epoch;
  const run = async () => {
    if (!N || mine !== epoch || (await permission()) !== 'on') return;
    const prefs = await loadPrefs();
    const today = dayKey(new Date());
    const load = <T,>(on: boolean, fn: () => Promise<T>) => (on ? fn().catch(() => null) : Promise.resolve(null));
    const [meetings, work, report] = await Promise.all([
      load(prefs.meetings, async () => nextMeetings(await api('/api/calendar'), 30)),
      load(prefs.deadlines, async () => { const [t, m] = await Promise.all([api('/api/tasks'), api('/api/milestones')]); return nextDeadlines(t.tasks, m, who.id, 30); }),
      load(prefs.report && who.reports, async () => { const [r, h] = await Promise.all([api(`/api/reports/daily?type=my&date=${today}`), api(`/api/holidays?from=${today}&to=${dayKey(new Date(Date.now() + 8 * 864e5))}`)]); return { sent: r.reports.length > 0, off: new Set<string>(h.holidays.map((x: any) => x.date)) }; }),
    ]);
    if (mine !== epoch) return;
    if (meetings || !prefs.meetings) await replace('meeting', (meetings || []).map(m => (allDay(m)
      ? { key: m.id, at: at9(toDate(m.startTime), 0), title: m.title, body: 'Today, all day.', url: '/meetings' }
      : { key: m.id, at: new Date(toDate(m.startTime).getTime() - prefs.lead * 60000), title: m.title, body: `Starts at ${fmtTime(m.startTime)}, in ${prefs.lead === 60 ? '1 hour' : `${prefs.lead} minutes`}.`, url: '/meetings' })), 25, mine);
    if (work || !prefs.deadlines) await replace('deadline', (work || []).flatMap(d => [1, 0].map(before => ({ key: `${d.kind}-${d.id}-${before}`, at: at9(toDate(d.date), before), title: `${d.kind === 'task' ? 'Task' : 'Milestone'} due ${before ? 'tomorrow' : 'today'}`, body: d.title, url: d.url }))), 25, mine);
    if (report || !prefs.report || !who.reports) {
      const days = !report ? [] : Array.from({ length: 8 }, (_, i) => new Date(Date.now() + i * 864e5))
        // 12:00 UTC is 5:30 PM in India, half an hour after reports open
        .map(d => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12)))
        .filter((d, i) => d.getUTCDay() % 6 !== 0 && !report.off.has(d.toISOString().slice(0, 10)) && !(i === 0 && report.sent));
      await replace('report', days.map(at => ({ key: at.toISOString().slice(0, 10), at, title: 'Daily report', body: "Reports are open. Send today's by 11:59 PM IST.", url: '/reports/submit' })), 6, mine);
    }
  };
  return (queue = queue.then(run).catch(e => console.warn('Reminders were not updated:', e?.message)));
}

export async function scheduled() {
  if (!N) return [];
  return (await N.getAllScheduledNotificationsAsync()).map(n => n.identifier.split(':')[0]);
}
export const testReminder = () => N?.scheduleNotificationAsync({ identifier: 'test:1', content: { title: 'Reminders are working', body: 'Meetings, deadlines and reports will look like this.', data: { url: '/reminders' }, sound: true }, trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: 'default' } });

export type PushState = 'on' | 'expo-go' | 'no-permission' | 'not-set-up' | 'web';
/** Tells the CRM where to send this phone's alerts. Android uses the CRM's own Firebase project; iPhone goes through Expo. */
export async function registerPush(): Promise<PushState> {
  if (!N) return 'web';
  if (isRunningInExpoGo()) return 'expo-go';
  if ((await permission()) !== 'on') return 'no-permission';
  const mine = epoch;
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    if (!Device.isDevice || (Platform.OS === 'ios' && !projectId)) return 'not-set-up';
    const token = Platform.OS === 'ios' ? (await N.getExpoPushTokenAsync({ projectId })).data : String((await N.getDevicePushTokenAsync()).data);
    if (mine !== epoch) return 'not-set-up';
    await send('POST', '/api/notifications/fcm-subscribe', { token, deviceType: Platform.OS });
    await AsyncStorage.setItem(PUSH, token);
    return 'on';
  } catch (e: any) { console.warn('Push is not available:', e?.message); return 'not-set-up'; }
}

/** Runs when someone signs out: nothing of theirs should keep appearing on this phone. */
export async function stopNotifications(signedIn: boolean) {
  epoch++;
  if (!N) return;
  const token = await AsyncStorage.getItem(PUSH).catch(() => null);
  if (token && signedIn) {
    // don't hold up signing out when there is no connection
    await Promise.race([send('DELETE', '/api/notifications/fcm-subscribe', { token }).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
  }
  await Promise.all([AsyncStorage.removeItem(PUSH), N.cancelAllScheduledNotificationsAsync(), N.dismissAllNotificationsAsync()]).catch(() => {});
}

/** Shows alerts while the app is open, and calls back with the address when one is tapped. */
export function listen(onOpen: (url: string) => void) {
  if (!N) return () => {};
  N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
  const open = (r: import('expo-notifications').NotificationResponse | null) => {
    const url = r?.notification.request.content.data?.url;
    if (r) N.clearLastNotificationResponse(); // so the next start doesn't open it again
    if (typeof url === 'string') onOpen(url);
  };
  open(N.getLastNotificationResponse());
  const sub = N.addNotificationResponseReceivedListener(open);
  return () => sub.remove();
}
