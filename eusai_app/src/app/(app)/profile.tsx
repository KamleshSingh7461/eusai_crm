import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { fmtDate, humanize } from '@/lib/format';
import { Avatar, Button, Card, confirm, Empty, Facts, Hero, Input, PersonRow, Row, Screen, Section, T, toast } from '@/ui';
import { FormSheet } from '@/ui/forms';
import { IdCard } from '@/ui/IdCard';

export default function Profile() {
  const { signOut } = useAuth();
  const q = useApi('/api/me');
  const id = useApi('/api/id-cards/mine');
  const [changing, setChanging] = useState(false);
  const [f, set] = useState({ currentPassword: '', newPassword: '' });
  const me = q.data;
  return (
    <Screen q={{ ...q, reload: async () => { await Promise.all([q.reload(), id.reload()]); } }}>{me && <>
      <Hero><Row style={{ gap: 16 }}><Avatar name={me.name || me.email} image={me.image} size={84} /><View style={{ flex: 1, gap: 2 }}><T v="display">{me.name || me.email}</T><T v="sub">{[id.data?.employee.designation, humanize(me.role), me.company?.code].filter(Boolean).join(' · ')}</T></View></Row></Hero>
      <Facts items={[['Email', me.email], ['Company', me.company?.legalName], ['Department', me.department], ['Employee ID', id.data?.employee.employeeCode], ['Designation', id.data?.employee.designation], ['Joined', id.data?.employee.dateOfJoining && fmtDate(id.data.employee.dateOfJoining)], ['Employment', humanize(id.data?.employee.employmentStatus)], ['Team size', me.teamSize || null]]} />
      <Section title="My ID card">{id.data?.card ? <IdCard card={id.data.card} state={id.data.state} /> : <Empty icon="id-card-outline" text={id.data ? "You don't have an ID card yet. HR issues it once your photo and details are complete." : 'Loading your card.'} />}</Section>
      {me.reportingManagers.length > 0 && <Section title="I report to">{me.reportingManagers.map((m: any) => <PersonRow key={m.id} p={m} />)}</Section>}
      {me.memberSpaces.length > 0 && <Section title="Departments">{me.memberSpaces.map((s: any) => <Card key={s.id} onPress={() => router.push(`/space/${s.id}`)}><T>{s.name}</T></Card>)}</Section>}
      <Button kind="plain" icon="notifications-outline" title="Reminders and alerts" onPress={() => router.push('/reminders')} />
      {me.hasPassword ? <Button kind="plain" title="Change password" onPress={() => setChanging(true)} /> : <T v="small">You sign in without a password. To set one, use the web app.</T>}
      <Button kind="danger" title="Sign out" onPress={() => confirm('Sign out?', "You'll need your password to sign in again.", 'Sign out', signOut)} />
      {changing && <FormSheet title="Change password" submit="Change password" disabled={!f.currentPassword || f.newPassword.length < 8} onClose={() => { setChanging(false); set({ currentPassword: '', newPassword: '' }); }} onSubmit={async () => { await send('POST', '/api/auth/password/change', f); toast('Password changed'); }}>
        <Input label="Current password" secureTextEntry autoComplete="current-password" value={f.currentPassword} onChangeText={currentPassword => set({ ...f, currentPassword })} />
        <Input label="New password (at least 8 characters)" secureTextEntry autoComplete="new-password" value={f.newPassword} onChangeText={newPassword => set({ ...f, newPassword })} />
      </FormSheet>}
    </>}</Screen>
  );
}
