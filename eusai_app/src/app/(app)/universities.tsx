import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { fmtDate, money, opts } from '@/lib/format';
import { openLink } from '@/lib/pick';
import { Badge, Button, c, Card, Chips, Empty, Fab, Facts, Group, ModuleIcon, Input, Item, Row, Screen, Search, Section, Select, Sheet, T, Tiles, tone } from '@/ui';
import { FormSheet } from '@/ui/forms';

const STATUS = opts('PROSPECT', 'PARTNER', 'INACTIVE');
export default function Universities() {
  const { access } = useAuth();
  const q = useApi('/api/universities');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('ALL');
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<{ u?: any } | null>(null);
  const [order, setOrder] = useState<any>(null);
  const orders = useApi<any[]>(openId ? `/api/orders?universityId=${openId}` : null);
  const all: any[] = q.data?.universities || [];
  const list = all.filter(u => (status === 'ALL' || u.status === status) && `${u.name} ${u.location || ''}`.toLowerCase().includes(text.toLowerCase()));
  const u = all.find(x => x.id === openId);
  const m = q.data?.meta;
  return <View style={{ flex: 1 }}><Screen q={q}>
    {m && <Tiles items={[{ label: 'Partners', value: m.partnerCount, icon: 'school', color: c.green, note: `${m.prospectCount} prospects` }, { label: 'Paid orders', value: money(m.paidValue), icon: 'cash', color: c.amber, note: `of ${money(m.totalValue)}` }]} />}
    <Search value={text} onChange={setText} placeholder="Search universities" /><Chips value={status} onChange={setStatus} options={[{ value: 'ALL', label: 'All' }, ...STATUS]} />
    {list.length > 0 && <Group>{list.map(x => <Item key={x.id} title={x.name} sub={`${x.location || 'No location'} · ${x._count.milestones} milestones · ${x._count.businessOrders} orders`} left={<ModuleIcon icon="school" color={tone(x.status)} />} right={<Badge value={x.status} />} onPress={() => setOpenId(x.id)} />)}</Group>}
    {!list.length && <Empty text="No universities here." />}
  </Screen>{!access.readOnly && <Fab label="Add university" onPress={() => setForm({})} />}
    {u && <Sheet open title="University" onClose={() => setOpenId(null)}><T v="title">{u.name}</T><Badge value={u.status} />{!!u.description && <T>{u.description}</T>}
      <Facts items={[['Location', u.location], ['Contact', u.contactPerson], ['Email', u.email], ['Phone', u.phone], ['Website', u.website]]} />
      {!!u.phone && <Button kind="plain" icon="call-outline" title="Call" onPress={() => openLink(`tel:${u.phone}`)} />}
      {access.lead && <Button kind="plain" title="Edit" onPress={() => { setOpenId(null); setForm({ u }); }} />}
      <Section title="Orders" right={access.readOnly ? null : <Button kind="plain" icon="add" title="Order" onPress={() => { setOpenId(null); setOrder(u); }} />}>{(orders.data || []).map(o => <Card key={o.id}><Row style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>{o.title}</T><Badge value={o.status} /></Row><T v="small">{money(o.amount)} · {fmtDate(o.date)}</T></Card>)}{orders.data && !orders.data.length && <Empty text="No orders yet." />}</Section></Sheet>}
    {form && <UniversityForm u={form.u} onClose={() => setForm(null)} onDone={q.reload} />}
    {order && <OrderForm u={order} onClose={() => setOrder(null)} onDone={q.reload} />}
  </View>;
}
const FIELDS: [string, string][] = [['name', 'Name'], ['location', 'Location'], ['contactPerson', 'Contact person'], ['email', 'Email'], ['phone', 'Phone'], ['website', 'Website'], ['description', 'Description']];
function UniversityForm({ u, onClose, onDone }: { u?: any; onClose: () => void; onDone: () => void }) {
  const { access } = useAuth();
  const [f, set] = useState<Record<string, string>>(() => ({ ...Object.fromEntries(FIELDS.map(([k]) => [k, u?.[k] || ''])), status: u?.status || 'PROSPECT' }));
  return <FormSheet title={u ? 'Edit university' : 'Add university'} disabled={!f.name.trim()} onClose={onClose} onSubmit={async () => { await send(u ? 'PATCH' : 'POST', '/api/universities', { ...f, ...(u ? { id: u.id } : {}) }); onDone(); }}>
    {FIELDS.map(([k, label]) => <Input key={k} label={label} value={f[k]} multiline={k === 'description'} autoCapitalize={k === 'email' || k === 'website' ? 'none' : 'sentences'} onChangeText={v => set({ ...f, [k]: v })} />)}
    {access.lead && <Select label="Status" value={f.status} options={STATUS} onChange={status => set({ ...f, status })} />}
  </FormSheet>;
}
function OrderForm({ u, onClose, onDone }: { u: any; onClose: () => void; onDone: () => void }) {
  const { access } = useAuth();
  const { data } = useApi<any[]>(`/api/milestones?universityId=${u.id}`);
  const [f, set] = useState({ title: '', amount: '', description: '', status: 'PENDING', milestoneId: '' });
  return <FormSheet title={`Order for ${u.name}`} submit="Add order" disabled={!f.title.trim() || !(Number(f.amount) > 0)} onClose={onClose} onSubmit={async () => { await send('POST', '/api/orders', { ...f, universityId: u.id }); onDone(); }}>
    <Input label="Title" value={f.title} onChangeText={title => set({ ...f, title })} /><Input label="Amount (₹)" keyboardType="numeric" value={f.amount} onChangeText={amount => set({ ...f, amount })} />
    <Select label="Milestone" value={f.milestoneId} allowNone="None" options={(data || []).map(m => ({ value: m.id, label: m.title }))} onChange={milestoneId => set({ ...f, milestoneId })} />
    {access.lead && <Select label="Status" value={f.status} options={opts('PENDING', 'PAID', 'CANCELLED')} onChange={status => set({ ...f, status })} />}
    <Input label="Description" multiline value={f.description} onChangeText={description => set({ ...f, description })} />
  </FormSheet>;
}
