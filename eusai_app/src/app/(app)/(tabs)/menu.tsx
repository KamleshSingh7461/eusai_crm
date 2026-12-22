import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { useApi } from '@/lib/useApi';
import { humanize } from '@/lib/format';
import { Avatar, c, Hero, ModuleIcon, Screen, Section, T, type IconName } from '@/ui';

export default function Menu() {
  const { access: a } = useAuth();
  const user = useMe();
  const me = useApi('/api/me').data;
  const sections: [string, [string, string, IconName, boolean?][]][] = [
    ['Work', [['Projects', '/projects', 'briefcase'], ['Milestones', '/milestones', 'flag'], ['Issues', '/issues', 'warning'], ['Departments', '/spaces', 'business'], ['Meetings', '/meetings', 'videocam'], ['Universities', '/universities', 'school'], ['Resources', '/resources', 'layers', a.resources], ['Recents', '/recent', 'time']]],
    ['Reports and money', [['Daily report', '/report-submit', 'create', a.submitsReports || a.manager], ['Reports', '/reports', 'bar-chart'], ['My expenses', '/expenses', 'wallet', !a.readOnly]]],
    ['Knowledge', [['EUSAI AI', '/assistant', 'sparkles'], ['Library', '/library', 'library'], ['Notes', '/notes', 'document-text'], ['Reminders', '/reminders', 'notifications'], ['Getting started', '/welcome', 'compass']]],
    ['Organisation', [['Team', '/team', 'people', a.team], ['Holidays', '/holidays', 'calendar'], ['Employee IDs', '/employee-ids', 'id-card', a.employeeIds], ['Companies', '/companies', 'storefront', a.companies], ['System admin', '/admin', 'shield-checkmark', a.admin]]],
  ];
  return (
    <Screen>
      <Hero><Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={() => router.push('/profile')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, opacity: pressed ? 0.7 : 1 })}>
        <Avatar name={user.name || user.email} image={me?.image} size={68} /><View style={{ flex: 1, gap: 2 }}><T v="display" numberOfLines={2} maxFontSizeMultiplier={1.2}>{user.name || user.email}</T><T v="sub">{[humanize(user.role), me?.company?.legalName].filter(Boolean).join(' · ')}</T></View>
      </Pressable></Hero>
      {sections.map(([title, items]) => <Section key={title} title={title}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 26, marginTop: 14, marginHorizontal: -8 }}>{items.filter(i => i[3] !== false).map(([label, to, icon]) => (
          <Pressable key={to} accessibilityRole="button" onPress={() => router.push(to as any)} style={({ pressed }) => ({ width: '25%', alignItems: 'center', gap: 10, transform: [{ scale: pressed ? 0.94 : 1 }] })}><ModuleIcon icon={icon} size={30} /><T v="small" color={c.soft} numberOfLines={2} maxFontSizeMultiplier={1.15} style={{ textAlign: 'center', fontWeight: '500' }}>{label}</T></Pressable>
        ))}</View>
      </Section>)}
    </Screen>
  );
}
