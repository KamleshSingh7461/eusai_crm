import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { humanize, money, opts } from '@/lib/format';
import { Badge, Card, Chips, Empty, Fab, Input, MultiSelect, Progress, Row, Screen, Select, Stats, T } from '@/ui';
import { FormSheet, useOptions } from '@/ui/forms';

const TYPES = opts('PERSONNEL', 'TOOL', 'MATERIAL', 'COMPUTE');
export default function Resources() {
  const { access } = useAuth();
  const q = useApi('/api/resources');
  const [type, setType] = useState('ALL');
  const [form, setForm] = useState<{ r?: any } | null>(null);
  const list = (q.data?.resources || []).filter((r: any) => type === 'ALL' || r.type === type);
  const m = q.data?.meta;
  return <View style={{ flex: 1 }}><Screen q={q}>
    {m && <Stats items={[['Allocated', `${m.totalAllocated}/${m.totalResources}`], ['Average use', `${m.avgUtilization}%`], ['Daily cost', money(m.totalDailyBurn)], ['Over 80%', m.highUtilizationCount]]} />}
    <Chips value={type} onChange={setType} options={[{ value: 'ALL', label: 'All' }, ...TYPES]} />
    {list.map((r: any) => <Card key={r.id} onPress={access.editResources ? () => setForm({ r }) : undefined}><Row style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>{r.name}</T><Badge value={r.status} /></Row><T v="small">{humanize(r.type)}{r.role ? ` · ${r.role}` : ''} · {money(r.hourlyRate)}/hour{r.projects.length ? ` · ${r.projects.map((p: any) => p.name).join(', ')}` : ''}</T><Progress value={r.utilization} /></Card>)}
    {!list.length && <Empty text="No resources here." />}
  </Screen>{access.editResources && <Fab label="Add resource" onPress={() => setForm({})} />}{form && <ResourceForm r={form.r} onClose={() => setForm(null)} onDone={q.reload} />}</View>;
}
function ResourceForm({ r, onClose, onDone }: { r?: any; onClose: () => void; onDone: () => void }) {
  const projects = useOptions('/api/projects');
  const [f, set] = useState({ name: r?.name || '', type: r?.type || 'PERSONNEL', role: r?.role || '', hourlyRate: String(r ? Number(r.hourlyRate) : ''), status: r?.status || 'AVAILABLE', utilization: String(r?.utilization || 0), projectIds: (r?.projects || []).map((p: any) => p.id) as string[] });
  const up = (p: Partial<typeof f>) => set({ ...f, ...p });
  return <FormSheet title={r ? r.name : 'Add resource'} disabled={!f.name.trim() || f.hourlyRate === '' || isNaN(Number(f.hourlyRate))} onClose={onClose} onSubmit={async () => { await send(r ? 'PUT' : 'POST', '/api/resources', { ...f, ...(r ? { id: r.id } : {}) }); onDone(); }}>
    {!r && <><Input label="Name" value={f.name} onChangeText={name => up({ name })} /><Select label="Type" value={f.type} options={TYPES} onChange={type => up({ type })} /></>}
    <Input label="Role" value={f.role} onChangeText={role => up({ role })} /><Input label="Hourly rate (₹)" keyboardType="numeric" value={f.hourlyRate} onChangeText={hourlyRate => up({ hourlyRate })} />
    {r && <><Select label="Status" value={f.status} options={opts('AVAILABLE', 'ALLOCATED', 'OFFLINE')} onChange={status => up({ status })} /><Input label="Utilisation (%)" keyboardType="number-pad" value={f.utilization} onChangeText={utilization => up({ utilization })} /></>}
    <MultiSelect label="Projects" values={f.projectIds} options={projects} onChange={projectIds => up({ projectIds })} placeholder="None" />
  </FormSheet>;
}
