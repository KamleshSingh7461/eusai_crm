import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useMe } from '@/lib/auth';
import { api, send, uploadFile } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { ago, fmtDate, humanize, opts } from '@/lib/format';
import { pickPhoto } from '@/lib/pick';
import { attempt, Badge, Button, Card, confirm, DateField, Empty, Facts, Img, Input, toast, Notice, Row, Screen, Section, Select, Sheet, T, Wrap } from '@/ui';
import { FormSheet, useOptions } from '@/ui/forms';
import { IdCard } from '@/ui/IdCard';

export default function Employee() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useApi(`/api/employees/${id}`);
  const cards = useApi(q.data?.canEdit ? `/api/id-cards?userId=${id}` : null);
  const [editing, setEditing] = useState(false);
  const [view, setView] = useState<any>(null);
  const [cancelling, setCancelling] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const e = q.data?.employee;
  const canEdit = q.data?.canEdit;
  const reload = async () => { await Promise.all([q.reload(), cards.reload()]); };
  const active = cards.data?.cards.find((x: any) => x.status === 'ACTIVE');
  const issue = () => attempt(async () => { const r = await send('POST', '/api/id-cards', { userIds: [id], mode: 'issue' }); setView({ card: r.cards[0], state: 'VALID' }); }).then(reload);
  return (
    <Screen q={{ ...q, reload }}>{e && <>
      <Row style={{ gap: 14 }}><Img uri={e.photoUrl} label={`Photo of ${e.name || e.email}`} style={{ width: 72, height: 90, borderRadius: 8 }} /><T v="title" style={{ flex: 1 }}>{e.name || e.email}</T></Row>
      <Wrap><Badge value={e.employmentStatus} />{e.company && <Badge label={e.company.code} color={e.company.brandColor || undefined} />}{e.loginBlocked && <Badge value="SUSPENDED" label="Sign-in blocked" />}</Wrap>
      <Facts items={[['Employee ID', e.employeeCode || 'Not issued'], ['Company', e.company?.legalName || 'Not set'], ['Designation', e.designation || 'Not set'], ['Joined', e.dateOfJoining ? fmtDate(e.dateOfJoining) : 'Not set'], ['Last working day', e.exitDate && fmtDate(e.exitDate)], ['Email', e.email]]} />
      {e.missing.length > 0 && <Notice text={`An employee ID is issued automatically once these are filled in: ${e.missing.join(', ')}.`} />}
      {canEdit && <Wrap>
        <Button title="Edit details" onPress={() => setEditing(true)} />
        <Button kind="plain" icon="camera-outline" title={e.photoUrl ? 'Change photo' : 'Add photo'} busy={busy} onPress={async () => { setBusy(true); await attempt(async () => { const f = await pickPhoto([4, 5]); if (f) await uploadFile('/api/images', f, { kind: 'PHOTO', targetId: id }); }); await reload(); setBusy(false); }} />
        {e.photoUrl && <Button kind="danger" title="Remove photo" onPress={() => confirm('Remove this photo?', 'A photo is needed to issue an ID card.', 'Remove', () => attempt(() => send('DELETE', `/api/images?kind=PHOTO&targetId=${id}`)).then(reload))} />}
      </Wrap>}
      {canEdit && <Section title="ID cards">
        {e.cardBlockers.length ? <Notice text={`Before a card can be issued: ${e.cardBlockers.join(', ')}.`} /> : <Button kind="plain" icon="id-card-outline" title={active ? 'Issue a replacement card' : 'Issue ID card'} onPress={() => (active ? confirm('Issue a replacement?', 'The current card stops working straight away.', 'Issue', issue) : issue())} />}
        {cards.data?.cards.map((x: any) => (
          <Card key={x.id}><Row style={{ justifyContent: 'space-between' }}><T>{x.cardNumber}</T><Badge value={x.status} /></Row><T v="small">Issued {fmtDate(x.issuedAt)} · Valid until {fmtDate(x.validUntil)} · Checked {x.checks} times{x.revokedReason ? ` · ${x.revokedReason}` : ''}</T>
            <Wrap><Button kind="plain" title="View" onPress={() => attempt(async () => setView(await api(`/api/id-cards/${x.id}`)))} />{x.status === 'ACTIVE' && <Button kind="danger" title="Cancel card" onPress={() => setCancelling(x)} />}</Wrap></Card>
        ))}
        {cards.data && !cards.data.cards.length && <Empty text="No cards issued yet." />}
      </Section>}
      {cards.data?.recentChecks.length > 0 && <Section title="Recent checks">{cards.data.recentChecks.map((r: any, i: number) => <Card key={i}><Row style={{ justifyContent: 'space-between' }}><T v="sub">{r.method === 'QR' ? 'QR scan' : 'Card number'} · {ago(r.at)}</T><Badge value={r.result} /></Row></Card>)}</Section>}
      {editing && <EditForm e={e} onClose={() => setEditing(false)} onDone={reload} />}
      {view && <Sheet open title="ID card" onClose={() => setView(null)}><IdCard card={view.card} state={view.state} /></Sheet>}
      {cancelling && <CancelForm card={cancelling} onClose={() => setCancelling(null)} onDone={reload} />}
    </>}</Screen>
  );
}

function CancelForm({ card, onClose, onDone }: { card: any; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('');
  return <FormSheet title={`Cancel ${card.cardNumber}`} submit="Cancel card" disabled={!reason} onClose={onClose} onSubmit={async () => { await send('PATCH', `/api/id-cards/${card.id}`, { reason }); onDone(); }}>
    <T v="sub">The card stops working straight away. This can&apos;t be undone, but you can issue a new one.</T>
    <Select label="Reason" value={reason} onChange={setReason} options={['Lost', 'Stolen', 'Damaged', 'Details changed', 'Other'].map(v => ({ value: v, label: v }))} />
  </FormSheet>;
}

function EditForm({ e, onClose, onDone }: { e: any; onClose: () => void; onDone: () => void }) {
  const me = useMe();
  const companies = useOptions('/api/companies', d => d.companies.filter((x: any) => x.isActive || x.id === e.company?.id));
  const [f, set] = useState({ name: e.name || '', companyId: e.company?.id || '', designation: e.designation || '', dateOfJoining: e.dateOfJoining || '', employmentStatus: e.employmentStatus, exitDate: e.exitDate || '' });
  const up = (p: Partial<typeof f>) => set({ ...f, ...p });
  const moving = !!e.company && f.companyId !== e.company.id;
  return (
    <FormSheet title="Employment details" onClose={onClose} onSubmit={async () => {
      const { name, companyId, ...rest } = f;
      const r = await send('PATCH', `/api/employees/${e.id}`, { ...rest, ...(e.id !== me.id ? { name } : {}), ...(companyId ? { companyId } : {}), exitDate: f.employmentStatus === 'ACTIVE' ? null : f.exitDate || null });
      if (r.issued) toast(`Employee ID ${r.issued} issued`);
      onDone();
    }}>
      {e.id !== me.id && <Input label="Full name" value={f.name} onChangeText={name => up({ name })} />}
      <Select label="Company" value={f.companyId} options={companies} onChange={companyId => up({ companyId })} />
      {moving && <Notice text="Moving company cancels their current ID card and issues a new employee ID." />}
      <Input label="Designation" value={f.designation} onChangeText={designation => up({ designation })} />
      <DateField label="Joining date" value={f.dateOfJoining} onChange={dateOfJoining => up({ dateOfJoining })} />
      <Select label="Status" value={f.employmentStatus} options={opts('ACTIVE', 'ON_NOTICE', 'EXITED')} onChange={employmentStatus => up({ employmentStatus })} />
      {f.employmentStatus !== 'ACTIVE' && <DateField label="Last working day" value={f.exitDate} onChange={exitDate => up({ exitDate })} />}
      {f.employmentStatus === 'EXITED' && e.employmentStatus !== 'EXITED' && <Notice text={`${humanize('EXITED')} people are signed out and can't sign in again.`} />}
    </FormSheet>
  );
}
