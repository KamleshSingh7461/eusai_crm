import { useCallback, useState } from 'react';
import { Linking, Switch, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { plural } from '@/lib/format';
import { loadPrefs, permission, registerPush, savePrefs, scheduled, syncReminders, testReminder, type Permission, type Prefs, type PushState } from '@/lib/reminders';
import { Button, c, Chips, Group, ModuleIcon, Item, Notice, Screen, Section, T, toast } from '@/ui';

const PUSH_TEXT: Record<PushState, string> = {
  on: 'On. New tasks, messages, meetings and approvals reach this phone even when the app is closed.',
  'expo-go': "Not available in Expo Go. It works once EUSAI is installed as its own app.",
  'no-permission': 'Allow notifications to turn this on.',
  'not-set-up': "Not set up for this build of the app yet.",
  web: 'Available on phones only.',
};

export default function Reminders() {
  const { access } = useAuth();
  const { id } = useMe();
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [allowed, setAllowed] = useState<Permission>('on');
  const [push, setPush] = useState<PushState | null>(null);
  const [kinds, setKinds] = useState<string[]>([]);
  const refresh = useCallback(async (ask = false) => {
    setPrefs(await loadPrefs());
    setAllowed(await permission(ask));
    await syncReminders({ id, reports: access.submitsReports });
    setKinds(await scheduled());
    setPush(await registerPush());
  }, [id, access.submitsReports]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const change = async (p: Partial<Prefs>) => { const next = { ...prefs!, ...p }; setPrefs(next); await savePrefs(next); await refresh(); };
  if (!prefs) return <Screen />;
  const count = (k: string) => plural(kinds.filter(x => x === k).length, 'reminder');
  const toggle = (key: 'meetings' | 'deadlines' | 'report', label: string) => <Switch accessibilityLabel={label} value={prefs[key]} onValueChange={v => change({ [key]: v })} trackColor={{ true: c.brand, false: c.raised }} thumbColor="#fff" />;
  return (
    <Screen>
      {allowed === 'ask' && <Notice color={c.amber} text="EUSAI needs your permission to show reminders." action="Allow notifications" onPress={() => refresh(true)} />}
      {allowed === 'off' && <Notice color={c.amber} text="Notifications are turned off for this app in your phone's settings." action="Open settings" onPress={() => Linking.openSettings()} />}
      {allowed === 'web' && <Notice text="Reminders work in the phone app." />}
      <Section title="Remind me about">
        <Group>
          <Item title="Meetings" sub={prefs.meetings ? `${count('meeting')} set` : 'Off'} left={<ModuleIcon icon="videocam" />} right={toggle('meetings', 'Meeting reminders')} />
          <Item title="Deadlines" sub={prefs.deadlines ? `9:00 AM the day before and on the day · ${count('deadline')} set` : 'Off'} left={<ModuleIcon icon="flag" />} right={toggle('deadlines', 'Deadline reminders')} />
          {access.submitsReports && <Item title="Daily report" sub={prefs.report ? `5:30 PM IST on working days until it's sent · ${count('report')} set` : 'Off'} left={<ModuleIcon icon="document-text" />} right={toggle('report', 'Daily report reminders')} />}
        </Group>
      </Section>
      {prefs.meetings && <Section title="Before a meeting"><Chips value={String(prefs.lead)} onChange={v => change({ lead: Number(v) })} options={[5, 15, 30, 60].map(n => ({ value: String(n), label: n === 60 ? '1 hour' : `${n} min` }))} /></Section>}
      <Section title="Push alerts"><Group><Item title="Alerts from the CRM" sub={push ? PUSH_TEXT[push] : 'Checking.'} left={<ModuleIcon icon="notifications" color={push === 'on' ? c.green : undefined} />} /></Group></Section>
      {allowed === 'on' && <Button kind="plain" icon="notifications" title="Send a test reminder" onPress={async () => { await testReminder(); toast('It arrives in 5 seconds'); }} />}
      <View><T v="small">Reminders update each time you open the app, including meetings other people add.</T></View>
    </Screen>
  );
}
