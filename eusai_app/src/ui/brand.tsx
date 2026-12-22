import React, { useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Image, Platform, Pressable, View } from 'react-native';
import { useNavigation } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Icon, type IconName } from './icons';
import Svg, { Circle, Path } from 'react-native-svg';
import { c, fillFor, GUTTER, OnHero, T } from './theme';

export const tick = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };
export const Seal = ({ size = 40, style }: { size?: number; style?: any }) => <Image source={require('../../assets/seal.png')} accessibilityIgnoresInvertColors accessibilityLabel="EUSAI" style={[{ width: size, height: size }, style]} />;
export const Lockup = ({ height = 34 }: { height?: number }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: height * 0.28 }}><Seal size={height} /><T style={{ fontSize: height * 0.62, lineHeight: height * 0.8, fontWeight: '600', letterSpacing: -0.4 }}>EUSAI</T></View>;

// The EUSAI seal gives the app its shapes: a scalloped edge, and a ring of coloured beads.
const BEADS = ['#FF7683', '#FFC65C', '#45D694', '#41CFDC', '#F784BE'];
/** The seal's outline, centred on 0,0 and 100 units wide. */
const SCALLOP = (() => {
  const n = 16, r = 45, at = (i: number) => { const a = (i / n) * 2 * Math.PI; return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`; };
  return `M${at(0)}${Array.from({ length: n }, (_, i) => `A10.5 10.5 0 0 1 ${at(i + 1)}`).join('')}Z`;
})();
export const Scallop = ({ size, color, children }: { size: number; color: string; children?: React.ReactNode }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><Svg width={size} height={size} viewBox="-50 -50 100 100" style={{ position: 'absolute' }}><Path d={SCALLOP} fill={color} /></Svg><View style={{ zIndex: 1 }}>{children}</View></View>
);
/** A row of scallops hanging from the bottom of a coloured field. */
export function ScallopEdge({ color }: { color: string }) {
  const [w, setW] = useState(0);
  const n = Math.max(1, Math.round(w / 20)), d = w / n;
  return <View pointerEvents="none" onLayout={e => setW(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, right: 0, top: '100%', marginTop: -1, height: d / 2 + 2 }}>
    {w > 0 && <Svg width={w} height={d / 2 + 2}><Path d={`M0 0V1${`a${d / 2} ${d / 2} 0 0 0 ${d} 0`.repeat(n)}V0Z`} fill={color} /></Svg>}
  </View>;
}
/** A field of solid colour from edge to edge. The first one on a screen also colours the header above it.
 *  `follows` places it directly under another field; `art` adds the seal's dots in the corner. */
export function Hero({ children, color = c.hero, follows, art }: { children: React.ReactNode; color?: string; follows?: boolean; art?: boolean }) {
  const nav = useNavigation();
  useEffect(() => { if (!follows) nav.setOptions({ headerStyle: { backgroundColor: color, borderBottomWidth: 0 } }); }, [nav, color, follows]);
  return (
    <OnHero value={true}><View style={{ marginHorizontal: -GUTTER, marginTop: follows ? -34 : -GUTTER, marginBottom: 22, zIndex: follows ? 1 : 2, backgroundColor: color, paddingHorizontal: GUTTER, paddingTop: follows ? 34 : 10, paddingBottom: 20, gap: 18 }}>
      {/* keeps the colour going when the page is pulled down */}
      {!follows && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -600, height: 601, backgroundColor: color }} />}
      {art && <View pointerEvents="none" style={{ position: 'absolute', right: 0, top: 0, width: 130, height: 120, overflow: 'hidden' }}><Svg width={130} height={120}>
        <Circle cx={112} cy={34} r={34} fill={BEADS[1]} /><Circle cx={58} cy={22} r={11} fill={BEADS[2]} /><Circle cx={76} cy={62} r={7} fill={BEADS[3]} /><Circle cx={120} cy={92} r={15} fill={BEADS[0]} />
      </Svg></View>}
      {children}
      <ScallopEdge color={color} />
    </View></OnHero>
  );
}
/** Progress as the beads around the seal. With `total` (up to 30) each bead is one person or thing. */
export function Ring({ value, size = 96, total, children, label }: { value: number; size?: number; total?: number; children?: React.ReactNode; label?: string }) {
  const v = Math.max(0, Math.min(100, value || 0));
  const hero = useContext(OnHero);
  const n = total && total >= 6 && total <= 30 ? total : 20;
  const lit = v > 0 ? Math.max(1, v < 100 ? Math.min(n - 1, Math.round((v / 100) * n)) : n) : 0;
  const r = Math.min(6.4, ((Math.PI * 43) / n) * 0.72);
  return (
    <View accessibilityRole="image" accessibilityLabel={`${label || 'Progress'}: ${Math.round(v)}%`} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="-50 -50 100 100" style={{ position: 'absolute' }}>
        {Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return <Circle key={i} cx={43 * Math.cos(a)} cy={43 * Math.sin(a)} r={i < lit ? r : r * 0.8} fill={i < lit ? BEADS[i % BEADS.length] : hero ? '#FFFFFF3D' : '#3A4058'} />; })}
      </Svg>
      {children ?? <T v={size < 90 ? 'h2' : 'number'}>{Math.round(v)}%</T>}
    </View>
  );
}
/** A module's icon on the seal's shape. */
export const IconTile = ({ icon, color, size = 42 }: { icon: IconName; color?: string; size?: number }) => {
  const hero = useContext(OnHero);
  return <Scallop size={size} color={hero ? '#FFFFFF2E' : fillFor(icon, color)}><Icon name={icon} size={size * 0.46} color="#fff" /></Scallop>;
};

/** Placeholder blocks while a screen loads. They pulse unless the phone is set to reduce motion. */
export function Skeleton() {
  const [a] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(still => {
      if (still || !live) return;
      const to = (toValue: number) => Animated.timing(a, { toValue, duration: 700, useNativeDriver: Platform.OS !== 'web' });
      loop = Animated.loop(Animated.sequence([to(0.45), to(1)]));
      loop.start();
    });
    return () => { live = false; loop?.stop(); };
  }, [a]);
  const bar = (width: any, height: number) => <View style={{ width, height, borderRadius: height / 2, backgroundColor: c.raised }} />;
  return <Animated.View accessibilityLabel="Loading" accessibilityRole="progressbar" style={{ gap: 26, paddingTop: 8, opacity: a }}>{bar('62%', 34)}{[0, 1, 2, 3, 4].map(i => <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: c.raised }} /><View style={{ flex: 1, gap: 9 }}>{bar(i % 2 ? '58%' : '74%', 13)}{bar('38%', 10)}</View></View>)}</Animated.View>;
}

let show: ((m: string) => void)[] = [];
/** A short confirmation at the bottom of the screen. */
export const toast = (message: string) => show[show.length - 1]?.(message);
export function ToastHost({ bottom = 100 }: { bottom?: number }) {
  const [text, setText] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const fn = (m: string) => { setText(m); AccessibilityInfo.announceForAccessibility(m); clearTimeout(timer.current); timer.current = setTimeout(() => setText(''), 3200); };
    show = [...show, fn];
    return () => { show = show.filter(x => x !== fn); clearTimeout(timer.current); };
  }, []);
  if (!text) return null;
  return <Pressable onPress={() => setText('')} style={{ position: 'absolute', left: 16, right: 16, bottom, alignItems: 'center' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F3F4F8', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, maxWidth: 480 }}><Icon name="checkmark-circle" size={20} color="#2F7D57" /><T color={'#1A1D29'} style={{ fontWeight: '500', flexShrink: 1 }}>{text}</T></View></Pressable>;
}

/** Column chart with the busiest column labelled, as on the web dashboards. */
export function Columns({ data, unit }: { data: { label: string; value: number }[]; unit: string }) {
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <View accessible accessibilityLabel={data.map(d => `${d.label}: ${d.value} ${unit}`).join(', ')} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 150 }}>
      {data.map((d, i) => (
        <View key={d.label + i} style={{ flex: 1, alignItems: 'center', gap: 5 }}>
          <T v="small" color={d.value ? c.text : c.dim} style={{ fontWeight: '600' }}>{d.value}</T>
          <View style={{ backgroundColor: d.value ? c.cyan : c.raised, width: '100%', maxWidth: 40, height: Math.max(4, (d.value / max) * 100), borderRadius: 7 }} />
          <T v="small" numberOfLines={1}>{d.label}</T>
        </View>
      ))}
    </View>
  );
}
export interface Slice { label: string; value: number; color: string; onPress?: () => void }
/** Donut with a readable legend. */
export function Donut({ data, center }: { data: Slice[]; center: string }) {
  const total = data.reduce((n, d) => n + d.value, 0);
  const R = 42, C = 2 * Math.PI * R;
  const arcs = data.filter(d => d.value > 0).map((d, i, all) => ({ ...d, at: all.slice(0, i).reduce((n, x) => n + x.value, 0) }));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
      <View style={{ width: 124, height: 124, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={124} height={124} viewBox="-52 -52 104 104" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle r={R} fill="none" stroke={c.raised} strokeWidth={13} />
          {arcs.map(d => { const len = (d.value / total) * C; const gap = arcs.length > 1 ? 2 : 0; return <Circle key={d.label} r={R} fill="none" stroke={d.color} strokeWidth={13} strokeDasharray={`${Math.max(1, len - gap)} ${C}`} strokeDashoffset={-(d.at / total) * C} />; })}
        </Svg>
        <T v="number">{total}</T><T v="small">{center}</T>
      </View>
      <View style={{ flex: 1, gap: 9 }}>{data.map(d => <View key={d.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: d.color }} /><T v="sub" style={{ flex: 1 }}>{d.label}</T><T v="sub" color={c.text} style={{ fontWeight: '600' }}>{d.value}</T></View>)}</View>
    </View>
  );
}
/** Area line for trends over time. */
export function Trend({ data, unit }: { data: { label: string; value: number }[]; unit: string }) {
  const [w, setW] = useState(0);
  const h = 120, max = Math.max(1, ...data.map(d => d.value));
  const pts = data.map((d, i) => [data.length > 1 ? 6 + (i / (data.length - 1)) * (w - 12) : w / 2, h - 8 - (d.value / max) * (h - 24)]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  return (
    <View accessible accessibilityLabel={data.map(d => `${d.label}: ${d.value} ${unit}`).join(', ')} onLayout={e => setW(e.nativeEvent.layout.width)} style={{ gap: 6 }}>
      {w > 0 && <Svg width={w} height={h}>
        <Path d={`${line} L${pts[pts.length - 1][0]} ${h} L${pts[0][0]} ${h} Z`} fill={c.cyan} fillOpacity={0.12} />
        <Path d={line} fill="none" stroke={c.cyan} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => <Circle key={i} cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 5 : 3} fill={i === pts.length - 1 ? '#fff' : c.cyan} />)}
      </Svg>}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{data.map((d, i) => <T key={i} v="small">{d.label}</T>)}</View>
    </View>
  );
}
