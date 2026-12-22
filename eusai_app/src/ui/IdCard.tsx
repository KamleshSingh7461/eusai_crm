import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { fmtDate } from '@/lib/format';
import { Badge, c, Img, Row, T } from './index';

const Line = ({ k, v }: { k: string; v?: string | null }) => (v ? <View><T style={{ color: '#64748B', fontSize: 11, lineHeight: 14 }}>{k}</T><T style={{ color: '#0F172A', fontSize: 14 }}>{v}</T></View> : null);

/** The employee's card, front and back details together, in the company's colour. */
export function IdCard({ card, state }: { card: any; state?: string | null }) {
  const brand = card.company.brandColor || c.brand;
  return (
    <View style={{ backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' }}>
      <View style={{ backgroundColor: brand, height: 8 }} />
      <View style={{ padding: 16, gap: 14 }}>
        <Row>{card.company.logoUrl && <Img uri={card.company.logoUrl} contain label={card.company.legalName} style={{ width: 48, height: 48 }} />}<T style={{ color: '#0F172A', fontWeight: '600', flex: 1 }}>{card.company.legalName}</T>{state && <Badge value={state} color={state === 'VALID' ? '#047857' : '#BE123C'} />}</Row>
        <Row style={{ alignItems: 'flex-start', gap: 14 }}>
          <Img uri={card.photoUrl} label={`Photo of ${card.name}`} style={{ width: 96, height: 120, borderRadius: 8, backgroundColor: '#E2E8F0' }} />
          <View style={{ flex: 1, gap: 6 }}><T style={{ color: '#0F172A', fontSize: 19, lineHeight: 24, fontWeight: '600' }}>{card.name}</T><T style={{ color: '#334155' }}>{card.designation}</T><Line k="Employee ID" v={card.employeeCode} /></View>
        </Row>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View style={{ gap: 6 }}><Line k="Joined" v={card.dateOfJoining && fmtDate(card.dateOfJoining)} /><Line k="Valid until" v={fmtDate(card.validUntil)} /><Line k="Card number" v={card.cardNumber} /></View>
          <View accessibilityLabel="QR code to verify this card"><QRCode value={card.verifyUrl} size={104} /></View>
        </Row>
        <Line k="If found, contact" v={[card.company.hrPhone, card.company.hrEmail].filter(Boolean).join(' · ')} />
      </View>
    </View>
  );
}
