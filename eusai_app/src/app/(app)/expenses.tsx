import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/useApi';
import { fmtDate, humanize, money } from '@/lib/format';
import { Badge, c, Empty, Fab, Group, Item, Screen, T, Tiles } from '@/ui';
import { ExpenseForm } from '@/ui/forms';

export default function Expenses() {
  const { access } = useAuth();
  const q = useApi<any[]>('/api/expenses?personal=true');
  const [creating, setCreating] = useState(false);
  const sum = (status: string) => (q.data || []).filter(e => e.status === status).reduce((n, e) => n + Number(e.amount), 0);
  return <View style={{ flex: 1 }}><Screen q={q}>
    {!!q.data?.length && <><Tiles items={[{ label: 'Waiting', value: money(sum('PENDING')), icon: 'hourglass', color: c.amber }, { label: 'Approved', value: money(sum('APPROVED')), icon: 'checkmark-circle', color: c.green }]} /><Group>{q.data.map(e => <Item key={e.id} title={e.description || humanize(e.category)} sub={[humanize(e.category), e.project?.name, fmtDate(e.date)].filter(Boolean).join(' · ')} right={<View style={{ alignItems: 'flex-end', gap: 4 }}><T style={{ fontWeight: '600' }}>{money(e.amount)}</T><Badge value={e.status} /></View>} />)}</Group></>}
    {!q.data?.length && <Empty icon="wallet-outline" text="You haven't logged any expenses." />}
  </Screen>{!access.readOnly && <Fab label="Log expense" onPress={() => setCreating(true)} />}{creating && <ExpenseForm onClose={() => setCreating(false)} onDone={q.reload} />}</View>;
}
