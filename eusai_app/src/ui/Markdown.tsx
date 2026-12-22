import { Text, View } from 'react-native';
import { openLink } from '@/lib/pick';
import { c, font, T } from './theme';

const inline = (s: string) => s.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g).map((p, i) => {
  if (p.startsWith('**') && p.endsWith('**') && p.length > 4) return <Text key={i} style={{ fontFamily: font('700') }}>{p.slice(2, -2)}</Text>;
  if (p.startsWith('`') && p.length > 2) return <Text key={i} style={{ color: c.accent }}>{p.slice(1, -1)}</Text>;
  const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(p);
  return link ? <Text key={i} accessibilityRole="link" style={{ color: c.accent }} onPress={() => openLink(link[2])}>{link[1]}</Text> : p;
});
/** The small part of Markdown that pages and the assistant use: headings, lists, bold, code and links. */
export const Markdown = ({ text }: { text: string }) => (
  <View style={{ gap: 6 }}>{text.split('\n').map((line, i) => {
    const h = /^#{1,6}\s+(.*)/.exec(line);
    const li = /^\s*(?:[-*•]|(\d+\.))\s+(.*)/.exec(line);
    if (h) return <T key={i} v="h2" accessibilityRole="header">{inline(h[1])}</T>;
    if (li) return <T key={i} selectable style={{ paddingLeft: 10 }}>{li[1] || '•'} {inline(li[2])}</T>;
    return line.trim() ? <T key={i} selectable>{inline(line)}</T> : null;
  })}</View>
);
