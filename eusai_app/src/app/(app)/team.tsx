import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { humanize, opts } from '@/lib/format';
import { attempt, Avatar, Badge, Button, c, Chips, confirm, Empty, Fab, Group, Input, MultiSelect, PersonItem, Row, Screen, Search, Select, Sheet, T, Tiles, toast } from '@/ui';
import { FormSheet, useOptions } from '@/ui/forms';

const ROLES = opts('EMPLOYEE', 'INTERN', 'TEAM_LEADER', 'MANAGER', 'DIRECTOR', 'MANAGEMENT');

export default function Team() {
  const { access } = useAuth();
  const q = useApi('/api/team?includeSuspended=true');
  const [text, setText] = useState('');
  const [role, setRole] = useState('ALL');
  const [open, setOpen] = useState<any>(null);
  const [form, setForm] = useState<{ user?: any } | null>(null);
  const me = useMe();
  const users: any[] = q.data?.users || [];
  const list = users.filter(u => (role === 'ALL' || (role === 'SUSPENDED' ? u.isSuspended : u.role === role && !u.isSuspended)) && `${u.name || ''} ${u.email} ${u.department || ''}`.toLowerCase().includes(text.toLowerCase()));
  const change = (fn: () => Promise<unknown>) => attempt(fn).then(ok => { if (ok) { setOpen(null); q.reload(); } });
  return (
    <View style={{ flex: 1 }}>
      <Screen q={q}>
        {q.data && <Tiles items={[{ label: 'People', value: users.filter(u => !u.isSuspended).length, icon: 'people', color: c.blue }, { label: 'Performance', value: `${q.data.meta.avgEfficiency}%`, icon: 'trending-up', color: c.green, note: 'Average weekly score' }]} />}
        <Search value={text} onChange={setText} placeholder="Search people" />
        <Chips value={role} onChange={setRole} options={[{ value: 'ALL', label: 'All' }, ...ROLES, { value: 'SUSPENDED', label: 'Suspended' }]} />
        {list.length > 0 && <Group>{list.map(u => <PersonItem key={u.id} p={u} sub={[humanize(u.role), u.department || `${u.activeTasks} tasks`].filter(Boolean).join(' · ')} onPress={() => setOpen(u)} right={u.isSuspended ? <Badge value="SUSPENDED" /> : <View style={{ alignItems: 'flex-end' }}><T style={{ fontWeight: '600' }}>{u.performanceScore || '–'}</T><T v="small" color={u.performanceTrend === 'UP' ? c.green : u.performanceTrend === 'DOWN' ? c.red : undefined}>{u.performanceTrend === 'UP' ? '↑ Improving' : u.performanceTrend === 'DOWN' ? '↓ Declining' : 'Steady'}</T></View>} />)}</Group>}
        {!list.length && <Empty text="No people here." />}
      </Screen>
      {access.manager && <Fab label="Invite" onPress={() => setForm({})} />}
      {form && <MemberForm user={form.user} team={users} onClose={() => setForm(null)} onDone={q.reload} />}
      {open && <Sheet open title={open.name || open.email} onClose={() => setOpen(null)}>
        <Row style={{ gap: 14 }}><Avatar name={open.name || open.email} image={open.image} size={56} /><View style={{ flex: 1 }}><T style={{ fontWeight: '600' }}>{humanize(open.role)}</T><T v="sub">{open.email}</T></View></Row>
        <Button title="View profile" onPress={() => { const id = open.id; setOpen(null); router.push(`/person/${id}`); }} />
        {access.manager && <>
          {!open.isSuspended && <Button kind="plain" title="Edit role, managers and departments" onPress={() => { const user = open; setOpen(null); setForm({ user }); }} />}
          <Button kind="plain" title="Send invitation again" onPress={() => change(async () => { await send('POST', `/api/team/${open.id}/invite`); toast(`Invitation sent to ${open.email}`); })} />
          {open.id !== me.id && (open.isSuspended
            ? <Button kind="plain" title="Restore access" onPress={() => change(() => send('PUT', '/api/team', { id: open.id, isSuspended: false }))} />
            : <Button kind="danger" title="Suspend access" onPress={() => confirm(`Suspend ${open.name || open.email}?`, 'They are signed out and removed from their departments, projects and chats, and their open tasks become unassigned.', 'Suspend', () => change(() => send('PUT', '/api/team', { id: open.id, isSuspended: true })))} />)}
        </>}
        {access.director && open.id !== me.id && <Button kind="danger" title="Delete permanently" onPress={() => confirm(`Delete ${open.name || open.email}?`, "Their reports, expenses, comments and messages are deleted too. This can't be undone. To keep the records, suspend them instead.", 'Delete', () => change(() => send('DELETE', `/api/team?id=${open.id}`)))} />}
      </Sheet>}
    </View>
  );
}

function MemberForm({ user, team, onClose, onDone }: { user?: any; team: any[]; onClose: () => void; onDone: () => void }) {
  const { access } = useAuth();
  const me = useMe();
  const spaces = useOptions('/api/spaces');
  const leaders = team.filter(u => ['DIRECTOR', 'MANAGER', 'TEAM_LEADER'].includes(u.role) && !u.isSuspended && u.id !== user?.id).map(u => ({ value: u.id, label: u.name || u.email }));
  const options = [...leaders, ...(leaders.some(l => l.value === me.id) || me.id === user?.id ? [] : [{ value: me.id, label: `${me.name || me.email} (me)` }]), ...(user?.reportingManagers || []).filter((m: any) => m.id !== me.id && !leaders.some(l => l.value === m.id)).map((m: any) => ({ value: m.id, label: m.name }))];
  const [f, set] = useState({ email: '', name: user?.name || '', role: user?.role || 'EMPLOYEE', managerIds: (user?.reportingManagers || []).map((m: any) => m.id) as string[], spaceIds: (user?.memberSpaces || []).map((s: any) => s.id) as string[] });
  const up = (p: Partial<typeof f>) => set({ ...f, ...p });
  return (
    <FormSheet title={user ? 'Edit member' : 'Invite someone'} submit={user ? 'Save' : 'Send invitation'} disabled={!user && !f.email.includes('@')} onClose={onClose} onSubmit={async () => {
      if (user) await send('PUT', '/api/team', { id: user.id, role: f.role, managerIds: f.managerIds, spaceIds: f.spaceIds, ...(access.director && user.id !== me.id ? { name: f.name } : {}) });
      else await send('POST', '/api/team', f);
      onDone();
    }}>
      {!user && <Input label="Work email" value={f.email} onChangeText={email => up({ email })} autoCapitalize="none" keyboardType="email-address" />}
      {(!user || (access.director && user.id !== me.id)) && <Input label="Name" value={f.name} onChangeText={name => up({ name })} />}
      {access.director ? <Select label="Role" value={f.role} options={ROLES} onChange={role => up({ role })} /> : <T v="small">Only a Director can set a role other than Employee.</T>}
      <MultiSelect label="Reports to" values={f.managerIds} options={options} onChange={managerIds => up({ managerIds })} />
      <MultiSelect label="Departments" values={f.spaceIds} options={spaces} onChange={spaceIds => up({ spaceIds })} />
      {!access.director && <T v="small" color={c.amber}>You can only place people in departments you manage. Saving removes any others.</T>}
    </FormSheet>
  );
}
