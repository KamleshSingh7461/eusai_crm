import React, { useCallback, useContext, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { useNavigation } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authHeaders, fileUrl } from '@/lib/api';
import { dayKey, fmtDate, humanize, toDate } from '@/lib/format';
import { ModuleIcon, Skeleton, tick, TintContext, tintAt, ToastHost } from './brand';
import { Icon, type IconName } from './icons';
import { c, font, GUTTER, inkFor, OnHero, SOLID, T } from './theme';

export { Icon, type IconName } from './icons';
export { GUTTER, T, c } from './theme';
export { Ring, Columns, Donut, Hero, ModuleIcon, Lockup, Seal, toast, Trend } from './brand';

const TONES: Record<string, string> = {
  DONE: c.green, COMPLETED: c.green, RESOLVED: c.green, APPROVED: c.green, PAID: c.green, PARTNER: c.green, ACTIVE: c.green, VALID: c.green, AVAILABLE: c.green, SUCCESS: c.green,
  IN_PROGRESS: c.blue, EXECUTION: c.blue, RESOLVING: c.blue, MANAGER: c.blue, INFO: c.blue, ALLOCATED: c.blue, MONITORING: c.blue,
  REVIEW: c.amber, MEDIUM: c.amber, PENDING: c.amber, WARNING: c.amber, ON_NOTICE: c.amber, OPEN: c.amber, PROSPECT: c.amber, EXPIRED: c.amber,
  HIGH: c.orange, CRITICAL: c.red, DELAYED: c.red, REJECTED: c.red, CANCELLED: c.red, REVOKED: c.red, EXITED: c.red, ERROR: c.red, OVERDUE: c.red, SUSPENDED: c.red,
  DIRECTOR: c.violet, PLANNING: c.violet, MANAGEMENT: c.violet, TEAM_LEADER: c.green,
};
export const tone = (s?: string | null) => TONES[s || ''] || c.grey;

export function confirm(title: string, message: string, action: string, onYes: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${title}\n${message}`)) onYes(); return; }
  Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: action, style: 'destructive', onPress: onYes }]);
}
export const notify = (title: string, message = '') => (Platform.OS === 'web' ? window.alert(`${title}\n${message}`) : Alert.alert(title, message));
/** Runs an action and shows the server's own message if it is refused. */
export async function attempt(fn: () => Promise<unknown>) {
  try { await fn(); return true; } catch (e: any) { notify("That didn't work", e.message); return false; }
}

export function Screen({ q, children, footer, pad = true }: {
  q?: { loading: boolean; error?: string; data?: unknown; reload: () => Promise<void> } | null;
  children?: React.ReactNode; footer?: React.ReactNode; pad?: boolean;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const nav = useNavigation();
  const at = useRef({ y: 0, length: 0, color: '' });
  // the header takes the colour of the page just below it, so there is no edge between them while scrolling
  const paint = useCallback(() => {
    const { y, length, color } = at.current;
    const next = length ? tintAt(Math.max(0, Math.round(y / 12) * 12), length) : c.bg;
    if (next === color || (!length && !color)) return;
    at.current.color = next;
    nav.setOptions({ headerStyle: { backgroundColor: next, borderBottomWidth: 0 } });
  }, [nav]);
  const setLength = useCallback((length: number) => { at.current.length = length; paint(); }, [paint]);
  return (
    <TintContext value={setLength}><KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView onScroll={e => { at.current.y = e.nativeEvent.contentOffset.y; paint(); }} scrollEventThrottle={32} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad ? GUTTER : 0, gap: 12, paddingBottom: 150, width: '100%', maxWidth: 760, alignSelf: 'center' }}
        refreshControl={q ? <RefreshControl refreshing={refreshing} tintColor={c.accent} colors={[c.brand]} onRefresh={async () => { setRefreshing(true); await q.reload(); setRefreshing(false); }} /> : undefined}>
        {q?.loading ? <Skeleton /> : (
          <>
            {!!q?.error && <Notice color={c.red} text={q.error} action="Try again" onPress={q.reload} />}
            {q && q.data === undefined ? null : children}
          </>
        )}
      </ScrollView>
      {footer}
    </KeyboardAvoidingView></TintContext>
  );
}

export const Notice = ({ text, color = c.accent, action, onPress }: { text: string; color?: string; action?: string; onPress?: () => void }) => (
  <View style={{ paddingVertical: 6, gap: 4 }}>
    <T v="sub" color={color}>{text}</T>
    {action && <Pressable accessibilityRole="button" hitSlop={10} onPress={onPress}><T v="sub" color={color} style={{ fontWeight: '600' }}>{action}</T></Pressable>}
  </View>
);

export function Card({ children, onPress, style }: { children: React.ReactNode; onPress?: () => void; style?: ViewStyle }) {
  if (!onPress) return <View style={[s.card, style]}>{children}</View>;
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.6 }, style]}>{children}</Pressable>;
}
export const Row = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, style]}>{children}</View>;
export const Wrap = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>{children}</View>;
export const Section = ({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) => (
  <View style={{ gap: 8, marginTop: 30 }}><Row style={{ justifyContent: 'space-between' }}><T v="title" accessibilityRole="header">{title}</T>{right}</Row>{children}</View>
);
export const Badge = ({ value, label, color = tone(value) }: { value?: string | null; label?: string; color?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center' }}><T v="small" color={color} style={{ fontWeight: '600' }}>{label ?? humanize(value)}</T></View>
);
export const Empty = ({ text, icon = 'file-tray-outline', action, onPress }: { text: string; icon?: IconName; action?: string; onPress?: () => void }) => (
  <View style={{ alignItems: 'center', gap: 12, paddingVertical: 30, paddingHorizontal: 20 }}><ModuleIcon icon={icon} size={40} /><T v="sub" style={{ textAlign: 'center' }}>{text}</T>{action && onPress && <Button kind="plain" title={action} onPress={onPress} />}</View>
);
export const Progress = ({ value, color }: { value: number; color?: string }) => (
  <View accessibilityRole="progressbar" accessibilityValue={{ now: value, min: 0, max: 100 }} style={{ height: 8, borderRadius: 4, backgroundColor: c.raised, overflow: 'hidden' }}>
    <View style={{ backgroundColor: color || c.accent, height: 8, borderRadius: 4, width: `${Math.max(0, Math.min(100, value || 0))}%` }} />
  </View>
);
export const Stats = ({ items }: { items: [string, React.ReactNode, string?][] }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
    {items.map(([label, value, color]) => (
      <View key={label} style={{ flexGrow: 1, flexBasis: '42%', gap: 2, paddingVertical: 8 }}><T v={String(value).length > 6 ? 'number' : 'display'} color={color}>{value}</T><T v="sub">{label}</T></View>
    ))}
  </View>
);
/** Labelled values, for detail screens. Blank values are left out. */
export const Facts = ({ items }: { items: [string, string | number | null | undefined][] }) => (
  <Group>{items.filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => (
    <View key={k} style={{ flexDirection: 'row', gap: 16, paddingVertical: 14 }}><T v="sub" style={{ width: '34%' }}>{k}</T><T selectable style={{ flex: 1, fontWeight: '500' }}>{v}</T></View>
  ))}</Group>
);
export const Bars = ({ data }: { data: { label: string; value: number; color?: string; onPress?: () => void }[] }) => {
  const max = Math.max(1, ...data.map(d => d.value));
  return <View style={{ gap: 14 }}>{data.map((d, i) => (
    <Pressable key={d.label + i} disabled={!d.onPress} onPress={d.onPress} accessibilityRole={d.onPress ? 'button' : undefined} style={{ gap: 6 }}><Row style={{ justifyContent: 'space-between' }}><T v="sub" color={c.text}>{d.label}</T><T v="sub" color={c.text} style={{ fontWeight: '600' }}>{d.value}</T></Row><Progress value={(d.value / max) * 100} color={d.color} /></Pressable>
  ))}</View>;
};

export function Button({ title, onPress, kind = 'primary', busy, disabled, icon, small }: { title: string; onPress: () => void; kind?: 'primary' | 'plain' | 'danger'; busy?: boolean; disabled?: boolean; icon?: IconName; small?: boolean }) {
  const hero = useContext(OnHero);
  const fg = kind === 'primary' ? '#fff' : kind === 'danger' ? c.red : hero ? '#fff' : c.accent;
  const solid = kind === 'primary';
  const bg = solid ? c.brand : 'transparent';
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!(disabled || busy) }} hitSlop={small ? 6 : 0} onPress={() => { tick(); onPress(); }} disabled={disabled || busy}
      style={({ pressed }) => [s.btn, small && { minHeight: 38, paddingHorizontal: 14, borderRadius: 10 }, !solid && { paddingHorizontal: 8 }, { backgroundColor: bg, opacity: disabled || busy ? 0.45 : pressed ? 0.8 : 1 }]}>
      {busy ? <ActivityIndicator color={fg} /> : <>{icon && <Icon name={icon} size={small ? 15 : 18} color={fg} />}<T v={small ? 'sub' : 'body'} color={fg} style={{ fontWeight: '600' }}>{title}</T></>}
    </Pressable>
  );
}
export const IconButton = ({ icon, label, onPress, color = c.text }: { icon: IconName; label: string; onPress: () => void; color?: string }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} style={({ pressed }) => ({ padding: 9, borderRadius: 20, backgroundColor: pressed ? c.raised : 'transparent' })}><Icon name={icon} size={22} color={color} /></Pressable>
);
/** `lift` raises the button above the dock on tab screens. */
export const Fab = ({ label, onPress, lift = 0 }: { label: string; onPress: () => void; lift?: number }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.fab, { bottom: 24 + lift }]}><Icon name="add" size={22} color="#fff" /><T color="#fff" style={{ fontWeight: '600' }}>{label}</T></Pressable>
);

const Label = ({ children }: { children?: string }) => (children ? <T v="sub" style={{ fontWeight: '500' }}>{children}</T> : null);
export function Input({ label, style, ...p }: { label?: string; ref?: React.Ref<React.ComponentRef<typeof TextInput>> } & TextInputProps) {
  const [on, setOn] = useState(false);
  return <View style={{ gap: 6 }}><Label>{label}</Label><TextInput accessibilityLabel={label || p.placeholder} placeholderTextColor={c.dim} selectionColor={c.accent} {...p} onFocus={e => { setOn(true); p.onFocus?.(e); }} onBlur={e => { setOn(false); p.onBlur?.(e); }} style={[s.input, on && { borderColor: c.accent }, p.multiline && { minHeight: 80, textAlignVertical: 'top' }, style]} /></View>;
}
export const Search = ({ value, onChange, placeholder = 'Search', autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean }) => (
  <View style={{ justifyContent: 'center' }}>
    <Input value={value} autoFocus={autoFocus} onChangeText={onChange} placeholder={placeholder} autoCorrect={false} autoCapitalize="none" returnKeyType="search" style={{ paddingLeft: 30, paddingRight: 42 }} />
    <View pointerEvents="none" style={{ position: 'absolute', left: 0 }}><Icon name="search" size={18} color={c.dim} /></View>
    {!!value && <View style={{ position: 'absolute', right: 4 }}><IconButton icon="close-circle" label="Clear search" color={c.dim} onPress={() => onChange('')} /></View>}
  </View>
);

export interface Option { value: string; label: string; hint?: string }
/** Tabs set as text; the open one is white. */
export const Chips = ({ options, value, onChange }: { options: Option[]; value: string; onChange: (v: string) => void }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 22, paddingHorizontal: GUTTER }} style={{ flexGrow: 0, marginHorizontal: -GUTTER }}>
    {options.map(o => {
      const on = o.value === value;
      return <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tick(); onChange(o.value); }} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center', gap: 4 }}><T v="h2" color={on ? c.text : c.dim} style={{ fontWeight: on ? '600' : '500' }}>{o.label}</T></Pressable>;
    })}
  </ScrollView>
);

export function Sheet({ open, title, onClose, children, footer }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <View style={{ alignSelf: 'center', width: 38, height: 5, borderRadius: 3, backgroundColor: '#454B63', marginTop: 8 }} />
        <Row style={{ justifyContent: 'space-between', paddingLeft: 20, paddingRight: 10, paddingVertical: 8 }}><T v="h2" accessibilityRole="header" numberOfLines={1} style={{ flex: 1 }}>{title}</T><IconButton icon="close" label="Close" color={c.sub} onPress={onClose} /></Row>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={60}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 16, paddingBottom: 60, width: '100%', maxWidth: 760, alignSelf: 'center' }}>{children}</ScrollView>
          {footer && <View style={{ paddingHorizontal: 20, paddingVertical: 12, gap: 8 }}>{footer}</View>}
        </KeyboardAvoidingView>
        <ToastHost bottom={40} />
      </SafeAreaView>
    </Modal>
  );
}

const Picker = ({ label, text, icon, onPress }: { label?: string; text: string; icon: IconName; onPress: () => void }) => (
  <View style={{ gap: 6 }}><Label>{label}</Label><Pressable accessibilityRole="button" accessibilityLabel={`${label || 'Choose'}: ${text}`} onPress={onPress} style={[s.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }]}><T numberOfLines={1} style={{ flex: 1 }}>{text}</T><Icon name={icon} size={17} color={c.dim} /></Pressable></View>
);
export function Select({ label, value, options, onChange, placeholder = 'Choose', allowNone }: { label?: string; value?: string | null; options: Option[]; onChange: (v: string) => void; placeholder?: string; allowNone?: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <Picker label={label} text={options.find(o => o.value === value)?.label || allowNone || placeholder} icon="chevron-down" onPress={() => setOpen(true)} />
    <Sheet open={open} title={label || placeholder} onClose={() => setOpen(false)}>
      <OptionList options={allowNone ? [{ value: '', label: allowNone }, ...options] : options} selected={[value || '']} onPick={v => { onChange(v); setOpen(false); }} />
    </Sheet>
  </>;
}
export function MultiSelect({ label, values, options, onChange, placeholder = 'Choose' }: { label: string; values: string[]; options: Option[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const names = options.filter(o => values.includes(o.value)).map(o => o.label);
  return <>
    <Picker label={label} text={names.length > 2 ? `${names.length} selected` : names.join(', ') || placeholder} icon="chevron-down" onPress={() => setOpen(true)} />
    <Sheet open={open} title={label} onClose={() => setOpen(false)}>
      <OptionList options={options} selected={values} onPick={v => onChange(values.includes(v) ? values.filter(x => x !== v) : [...values, v])} />
      <Button title="Done" onPress={() => setOpen(false)} />
    </Sheet>
  </>;
}
function OptionList({ options, selected, onPick }: { options: Option[]; selected: string[]; onPick: (v: string) => void }) {
  const [q, setQ] = useState('');
  const shown = options.filter(o => `${o.label} ${o.hint || ''}`.toLowerCase().includes(q.toLowerCase()));
  return <>
    {options.length > 8 && <Search value={q} onChange={setQ} />}
    {shown.length > 0 && <Group>{shown.map(o => <Item key={o.value} title={o.label} sub={o.hint} onPress={() => onPick(o.value)} right={<Icon name={selected.includes(o.value) ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={selected.includes(o.value) ? c.accent : c.line} />} />)}</Group>}
    {!shown.length && <Empty icon="search" text="No matches." />}
  </>;
}

/** Month grid used by the date field and the holiday calendar. `marks` colours a day. */
export function MonthGrid({ month, onMonth, selected, marks = {}, onPick }: { month: Date; onMonth: (d: Date) => void; selected?: string; marks?: Record<string, string>; onPick?: (day: string) => void }) {
  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7;
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => dayKey(new Date(month.getFullYear(), month.getMonth(), i + 1)))] as (string | null)[];
  }, [month]);
  const today = dayKey(new Date());
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => onMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} />
        <T v="h2">{fmtDate(month).split(' ').slice(1).join(' ')}</T>
        <IconButton icon="chevron-forward" label="Next month" onPress={() => onMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} />
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <T key={i} v="small" style={{ width: '14.28%', textAlign: 'center' }}>{d}</T>)}
        {cells.map((d, i) => d ? (
          <Pressable key={d} accessibilityRole="button" accessibilityLabel={fmtDate(d)} disabled={!onPick} onPress={() => onPick?.(d)} style={{ width: '14.28%', height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: d === selected ? c.brand : marks[d] ? marks[d] + '33' : 'transparent', borderWidth: d === today ? 1 : 0, borderColor: c.accent }}><T color={d === selected ? '#fff' : marks[d] || c.text} style={{ fontWeight: d === selected || marks[d] ? '600' : '400' }}>{+d.slice(8)}</T></View>
          </Pressable>
        ) : <View key={`x${i}`} style={{ width: '14.28%', height: 44 }} />)}
      </View>
    </Card>
  );
}
export function DateField({ label, value, onChange }: { label: string; value?: string | null; onChange: (day: string) => void }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => (value ? toDate(value) : new Date()));
  return <>
    <Picker label={label} text={value ? fmtDate(value) : 'Pick a date'} icon="calendar-outline" onPress={() => { setMonth(value ? toDate(value) : new Date()); setOpen(true); }} />
    <Sheet open={open} title={label} onClose={() => setOpen(false)}>
      <Row><View style={{ flex: 1 }}><Button kind="plain" title="− Year" onPress={() => setMonth(new Date(month.getFullYear() - 1, month.getMonth(), 1))} /></View><View style={{ flex: 1 }}><Button kind="plain" title="+ Year" onPress={() => setMonth(new Date(month.getFullYear() + 1, month.getMonth(), 1))} /></View></Row>
      <MonthGrid month={month} onMonth={setMonth} selected={value || undefined} onPick={d => { onChange(d); setOpen(false); }} />
    </Sheet>
  </>;
}

/** Images under /api/images need the sign-in token, so it is sent with the request. */
export const Img = ({ uri, style, label, contain }: { uri?: string | null; style: any; label?: string; contain?: boolean }) =>
  uri ? <Image accessibilityLabel={label} source={{ uri: fileUrl(uri), headers: uri.startsWith('/api/') ? authHeaders() : undefined }} style={style} resizeMode={contain ? 'contain' : 'cover'} /> : null;
const HUES = [SOLID.pink, SOLID.blue, SOLID.green, SOLID.violet, SOLID.orange, SOLID.cyan, SOLID.red, SOLID.indigo];
/** Each name always gets the same colour. */
export const hueFor = (name?: string | null) => HUES[[...(name || '?')].reduce((n, x) => n + x.charCodeAt(0), 0) % HUES.length];
export function Avatar({ name, image, size = 40, online }: { name?: string | null; image?: string | null; size?: number; online?: boolean }) {
  const box = { width: size, height: size, borderRadius: size / 2 };
  return <View style={box}>
    {image ? <Img uri={image} style={box} /> : <View style={[box, { backgroundColor: hueFor(name), alignItems: 'center', justifyContent: 'center' }]}><T color="#fff" style={{ fontWeight: '600', fontSize: size * 0.36, lineHeight: size * 0.5 }}>{(name || '?').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase()}</T></View>}
    {online && <View accessibilityLabel="Online" style={{ position: 'absolute', right: -1, bottom: -1, width: size * 0.32, height: size * 0.32, borderRadius: size, backgroundColor: c.green, borderWidth: 2, borderColor: c.card }} />}
  </View>;
}
/** Rows on the background, held apart by space alone. Use with Item. */
export const Group = ({ children }: { children: React.ReactNode }) => {
  const rows = React.Children.toArray(children);
  return <View>{rows}</View>;
};
/** `alert` is the urgent part of the second line, such as "3 days late"; it is drawn in red before `sub`. */
export function Item({ title, sub, alert, subColor, left, right, onPress, below, done }: { title: string; sub?: string | null; alert?: string | null; subColor?: string; left?: React.ReactNode; right?: React.ReactNode; onPress?: () => void; below?: React.ReactNode; done?: boolean }) {
  // a button can't sit inside another button, so `below` is drawn outside the pressable row
  const row = <Row style={{ gap: 14 }}>{left}<View style={{ flex: 1, gap: 2 }}><T numberOfLines={2} style={{ fontWeight: '500' }} color={done ? c.sub : undefined}>{title}</T>{!!(sub || alert) && <T v="small" numberOfLines={2} color={subColor}>{!!alert && <T v="small" color={c.red} style={{ fontWeight: '600' }}>{alert}</T>}{alert && sub ? ' · ' : ''}{sub}</T>}</View>{right}</Row>;
  return <View>{onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ paddingVertical: 14, opacity: pressed ? 0.6 : 1 })}>{row}</Pressable> : <View style={{ paddingVertical: 14 }}>{row}</View>}{below && <View style={{ paddingBottom: 14 }}>{below}</View>}</View>;
}
export const PersonItem = ({ p, right, onPress, sub, online }: { p: any; right?: React.ReactNode; onPress?: () => void; sub?: string; online?: boolean }) => (
  <Item left={<Avatar name={p?.name || p?.email} image={p?.image} online={online} />} title={p?.name || p?.email || 'Unassigned'} sub={sub ?? humanize(p?.role)} right={right} onPress={onPress} />
);
export const PersonRow = (p: React.ComponentProps<typeof PersonItem>) => <Group><PersonItem {...p} /></Group>;
export const Chevron = () => <Icon name="chevron-forward" size={17} color={c.dim} />;

/** Headline numbers. Each tile can open the list behind it. */
export interface Tile { label: string; value: React.ReactNode; icon: IconName; color?: string; note?: string; onPress?: () => void }
export const Tiles = ({ items }: { items: Tile[] }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 22, paddingVertical: 8 }}>{items.map(t => {
    const ink = inkFor(t.icon, t.color);
    return <Pressable key={t.label} accessibilityRole={t.onPress ? 'button' : undefined} disabled={!t.onPress} onPress={t.onPress} style={({ pressed }) => ({ flexGrow: 1, flexBasis: '42%', opacity: pressed ? 0.6 : 1 })}>
      <T v={String(t.value).length > 6 ? 'number' : 'figure'} color={ink}>{t.value}</T>
      <Row style={{ gap: 6, marginTop: 2 }}><Icon name={t.icon} size={16} color={ink} /><T style={{ fontWeight: '600', flexShrink: 1 }}>{t.label}</T></Row>
      {!!t.note && <T v="small" numberOfLines={2}>{t.note}</T>}
    </Pressable>;
  })}</View>
);
export const Panel = ({ title, sub, action, onAction, children }: { title: string; sub?: string; action?: string; onAction?: () => void; children: React.ReactNode }) => (
  <View style={{ gap: 18, marginTop: 34 }}><Row style={{ alignItems: 'flex-end' }}><View style={{ flex: 1 }}><T v="title" accessibilityRole="header">{title}</T>{!!sub && <T v="small">{sub}</T>}</View>{action && <Pressable accessibilityRole="button" hitSlop={12} onPress={onAction}><T v="sub" color={c.accent} style={{ fontWeight: '600' }}>{action}</T></Pressable>}</Row>{children}</View>
);

const s = StyleSheet.create({
  card: { paddingVertical: 12, gap: 8 },
  btn: { minHeight: 50, borderRadius: 12, paddingHorizontal: 22, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 48, borderColor: '#646C86', borderBottomWidth: 1, color: c.text, paddingHorizontal: 0, paddingVertical: 12, fontSize: 16, fontFamily: font() },
  fab: { position: 'absolute', right: GUTTER, bottom: 24, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.brand, borderRadius: 14, paddingHorizontal: 18, height: 52, elevation: 3, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
});
