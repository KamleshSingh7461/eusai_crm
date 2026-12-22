import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { dayKey, fmtDate } from '@/lib/format';
import { attempt, c, Card, confirm, DateField, Empty, Fab, IconButton, Input, MonthGrid, Notice, Row, Screen, Section, T } from '@/ui';
import { FormSheet } from '@/ui/forms';

export default function Holidays() {
  const { access } = useAuth();
  const [month, setMonth] = useState(new Date());
  const year = month.getFullYear();
  const q = useApi(`/api/holidays?year=${year}`);
  const mine = useApi(access.submitsReports ? `/api/reports/daily?type=my&startDate=${year}-01-01&endDate=${year}-12-31` : null);
  const [form, setForm] = useState<{ date: string; name: string } | null>(null);
  const list: any[] = q.data?.holidays || [];
  const marks = useMemo(() => ({ ...Object.fromEntries((mine.data?.reports || []).map((r: any) => [dayKey(new Date(r.date)), c.green])), ...Object.fromEntries((q.data?.holidays || []).map((h: any) => [h.date, c.violet])) }), [mine.data, q.data]);
  return (
    <View style={{ flex: 1 }}>
      <Screen q={q}>
        {q.data?.today.reason && <Notice color={c.violet} text={`Today is a day off: ${q.data.today.reason}.`} />}
        <MonthGrid month={month} onMonth={setMonth} marks={marks} onPick={q.data?.canEdit ? d => setForm({ date: d, name: list.find(h => h.date === d)?.name || '' }) : undefined} />
        <Row><T v="small" color={c.violet}>● Holiday</T>{access.submitsReports && <T v="small" color={c.green}>● Report submitted</T>}</Row>
        <Section title={`Holidays in ${year}`}>{list.map(h => <Card key={h.id}><Row><View style={{ flex: 1 }}><T>{h.name}</T><T v="small">{fmtDate(h.date)}</T></View>{q.data.canEdit && <IconButton icon="trash-outline" label={`Delete ${h.name}`} color={c.red} onPress={() => confirm(`Delete ${h.name}?`, 'Reports will be expected on that day.', 'Delete', () => attempt(() => send('DELETE', `/api/holidays?id=${h.id}`)).then(q.reload))} />}</Row></Card>)}{!list.length && <Empty text="No holidays added for this year." />}</Section>
      </Screen>
      {q.data?.canEdit && <Fab label="Add holiday" onPress={() => setForm({ date: dayKey(new Date()), name: '' })} />}
      {form && <FormSheet title="Holiday" disabled={!form.name.trim()} onClose={() => setForm(null)} onSubmit={async () => { await send('POST', '/api/holidays', form); q.reload(); }}><DateField label="Date" value={form.date} onChange={date => setForm({ ...form, date })} /><Input label="Name" value={form.name} onChangeText={name => setForm({ ...form, name })} /></FormSheet>}
    </View>
  );
}
