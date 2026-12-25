import { useState } from 'react';
import { Switch, View } from 'react-native';
import { send, uploadFile } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { pickPhoto } from '@/lib/pick';
import { attempt, Badge, Button, c, Chevron, confirm, Empty, Fab, Facts, Group, Img, Input, Item, MultiSelect, Row, Screen, Section, Select, Sheet, Stats, T, Wrap } from '@/ui';
import { FormSheet, useOptions } from '@/ui/forms';

export default function Companies() {
  const q = useApi('/api/companies');
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<{ company?: any } | null>(null);
  const [busy, setBusy] = useState('');
  const list: any[] = q.data?.companies || [];
  const x = list.find(i => i.id === openId);
  const image = async (kind: 'LOGO' | 'STAMP' | 'SIGNATURE') => { setBusy(kind); await attempt(async () => { const f = await pickPhoto(); if (f) await uploadFile('/api/images', f, { kind, targetId: x.id }); }); await q.reload(); setBusy(''); };
  return (
    <View style={{ flex: 1 }}>
      <Screen q={q}>
        {list.length > 0 && <Group>{list.map(i => <Item key={i.id} title={i.legalName} sub={`${i.staff.active} staff · ${i.idsIssued} IDs issued${i.staff.missingId ? ` · ${i.staff.missingId} without an ID` : ''}`} left={<View style={{ width: 44, height: 44, borderRadius: 13, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>{i.logoUrl ? <Img uri={i.logoUrl} contain style={{ width: 36, height: 36 }} /> : <T color={i.brandColor || c.brand} style={{ fontWeight: '600', fontSize: 12 }}>{i.code.slice(0, 5)}</T>}</View>} right={i.isActive ? <Chevron /> : <Badge label="Inactive" />} onPress={() => setOpenId(i.id)} />)}</Group>}
        {!list.length && <Empty text="No companies yet." />}
      </Screen>
      <Fab label="Add company" onPress={() => setForm({})} />
      {x && <Sheet open title={x.code} onClose={() => setOpenId(null)}>
        <T v="title">{x.legalName}</T>
        <Stats items={[['Staff', x.staff.active], ['Exited', x.staff.exited]]} />
        <Facts items={[['CIN', x.cin], ['GSTIN', x.gstin], ['Registered address', x.registeredAddress], ['Office address', x.officeAddress], ['Website', x.website], ['HR email', x.hrEmail], ['HR phone', x.hrPhone], ['Email domains', x.emailDomains.join(', ')], ['Verification address', x.verifyDomain], ['Signatory', [x.signatoryName, x.signatoryTitle].filter(Boolean).join(', ')], ['HR people', x.hrUsers.map((h: any) => h.name || h.email).join(', ')], ['Card validity', `${x.cardValidityMonths / 12} years`]]} />
        <Button title="Edit details" onPress={() => { setOpenId(null); setForm({ company: x }); }} />
        {(['LOGO', 'STAMP', 'SIGNATURE'] as const).map(kind => { const url = kind === 'LOGO' ? x.logoUrl : kind === 'STAMP' ? x.stampUrl : x.signatureUrl; const name = kind.toLowerCase(); return (
          <Section key={kind} title={kind === 'LOGO' ? 'Logo' : kind === 'STAMP' ? 'Company stamp' : 'Signature'}>{url && <View style={{ backgroundColor: '#fff', borderRadius: 10, padding: 10 }}><Img uri={url} contain label={`${x.legalName} ${name}`} style={{ height: 70, width: '100%' }} /></View>}
            <Wrap><Button kind="plain" title={url ? `Change ${name}` : `Add ${name}`} busy={busy === kind} onPress={() => image(kind)} />{url && <Button kind="danger" title="Remove" onPress={() => confirm(`Remove the ${name}?`, "It's printed on ID cards.", 'Remove', () => attempt(() => send('DELETE', `/api/images?kind=${kind}&targetId=${x.id}`)).then(q.reload))} />}</Wrap></Section>
        ); })}
      </Sheet>}
      {form && <CompanyForm company={form.company} onClose={() => setForm(null)} onDone={q.reload} />}
    </View>
  );
}

const TEXT: [string, string][] = [['legalName', 'Legal name'], ['code', 'Short code (used in employee IDs)'], ['cin', 'CIN'], ['gstin', 'GSTIN'], ['registeredAddress', 'Registered address'], ['officeAddress', 'Office address'], ['website', 'Website'], ['hrEmail', 'HR email'], ['hrPhone', 'HR phone'], ['signatoryName', 'Signatory name'], ['signatoryTitle', 'Signatory title'], ['brandColor', 'Brand colour, like #1D4ED8'], ['verifyDomain', 'Verification address, like verify.company.com']];

function CompanyForm({ company, onClose, onDone }: { company?: any; onClose: () => void; onDone: () => void }) {
  const people = useOptions('/api/users');
  const [f, set] = useState<Record<string, any>>(() => ({ ...Object.fromEntries(TEXT.map(([k]) => [k, company?.[k] || ''])), emailDomains: (company?.emailDomains || []).join(', '), cardValidityMonths: String(company?.cardValidityMonths || 24), hrUserIds: (company?.hrUsers || []).map((h: any) => h.id), isActive: company?.isActive ?? true }));
  const up = (k: string, v: any) => set({ ...f, [k]: v });
  return (
    <FormSheet title={company ? 'Edit company' : 'Add company'} submit={company ? 'Save' : 'Add company'} disabled={!f.legalName.trim() || !f.code.trim()} onClose={onClose} onSubmit={async () => { await send(company ? 'PATCH' : 'POST', company ? `/api/companies/${company.id}` : '/api/companies', { ...f, cardValidityMonths: Number(f.cardValidityMonths) }); onDone(); }}>
      {TEXT.map(([k, label]) => <Input key={k} label={label} value={f[k]} onChangeText={v => up(k, v)} multiline={k.endsWith('Address')} autoCapitalize={['code', 'cin', 'gstin'].includes(k) ? 'characters' : ['website', 'hrEmail', 'verifyDomain'].includes(k) ? 'none' : 'sentences'} />)}
      <Input label="Email domains that can sign in, separated by commas" value={f.emailDomains} onChangeText={v => up('emailDomains', v)} autoCapitalize="none" />
      <MultiSelect label="HR people" values={f.hrUserIds} options={people} onChange={v => up('hrUserIds', v)} placeholder="Directors only" />
      <Select label="Card validity" value={f.cardValidityMonths} onChange={v => up('cardValidityMonths', v)} options={[['12', '1 year'], ['24', '2 years'], ['36', '3 years'], ['60', '5 years']].map(([value, label]) => ({ value, label }))} />
      <Row style={{ justifyContent: 'space-between' }}><T>Active</T><Switch accessibilityLabel="Active" value={f.isActive} onValueChange={v => up('isActive', v)} /></Row>
    </FormSheet>
  );
}
