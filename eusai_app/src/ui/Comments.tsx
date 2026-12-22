import { Pressable, View } from 'react-native';
import { ago, humanize } from '@/lib/format';
import { openLink } from '@/lib/pick';
import { Avatar, Card, Img, Row, T, Wrap, Icon, c } from './index';

/** Completion notes with their proof files; pictures show as thumbnails. */
export const Comments = ({ items }: { items: any[] }) => <>{items.map(m => (
  <Card key={m.id} style={{ gap: 10 }}>
    <Row style={{ gap: 10 }}><Avatar name={m.user?.name} size={32} /><View style={{ flex: 1 }}><T v="sub" color={c.text} style={{ fontWeight: '600' }}>{m.user?.name}</T><T v="small">{[humanize(m.user?.role), ago(m.timestamp)].filter(Boolean).join(' · ')}</T></View></Row>
    {!!m.text && <T selectable>{m.text}</T>}
    {Array.isArray(m.attachments) && m.attachments.length > 0 && <Wrap>{m.attachments.map((a: string, i: number) => /\.(jpe?g|png|gif|webp)$/i.test(a)
      ? <Pressable key={a} accessibilityRole="imagebutton" accessibilityLabel={`Open attachment ${i + 1}`} onPress={() => openLink(a)}><Img uri={a} style={{ width: 104, height: 104, borderRadius: 12, backgroundColor: c.raised }} /></Pressable>
      : <Pressable key={a} accessibilityRole="link" onPress={() => openLink(a)} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: c.raised, borderRadius: 12, padding: 12 }}><Icon name="document-attach" size={18} color={c.accent} /><T v="sub" color={c.text}>Attachment {i + 1}</T></Pressable>)}</Wrap>}
  </Card>
))}</>;
