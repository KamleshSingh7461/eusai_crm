import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Keyboard, Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { tick } from './brand';
import { Icon, type IconName } from './icons';
import { c, T } from './theme';

/** Each tab has its own colour when it is open. */
const TABS: ([name: string, label: string, icon: IconName, color: string] | null)[] = [['index', 'Home', 'home', c.orange], ['tasks', 'Tasks', 'checkbox', c.blue], null, ['messages', 'Messages', 'chatbubble', c.green], ['menu', 'More', 'grid', c.pink]];
const native = Platform.OS !== 'web';
const H = 62, BUTTON = 66, FADE = 36;
/** Space the dock takes at the bottom of a tab screen, above the phone's own bar. */
export const DOCK = H;

// The logo's outer ring, from branding/logo/seal.svg: 16 lobes with a rivet in each, and an open white centre.
const LOBES = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return [221 * Math.sin(a), -221 * Math.cos(a)]; });
const SealRing = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="-256 -256 512 512">
    <Defs><LinearGradient id="seal" gradientUnits="userSpaceOnUse" x1="0" y1="-230" x2="0" y2="253"><Stop offset={0} stopColor="#EC2829" /><Stop offset={0.42} stopColor="#A2359F" /><Stop offset={0.9} stopColor="#4052C6" /></LinearGradient></Defs>
    <Circle r={221} fill="url(#seal)" />
    {LOBES.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={33} fill="url(#seal)" />)}
    {LOBES.map(([x, y], i) => <Circle key={i} cx={x * 0.98} cy={y * 0.98} r={11} fill="#fff" />)}
    <Circle r={168} fill="#fff" />
    <Circle r={148} fill="none" stroke="url(#seal)" strokeWidth={9} />
  </Svg>
);

export function Dock({ active, unread, onCreate }: { active: string; unread: number; onCreate: () => void }) {
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const [typing, setTyping] = useState(false);
  const [still, setStill] = useState(false);
  const [press] = useState(() => new Animated.Value(1));
  const height = H + insets.bottom;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => sub.remove();
  }, []);
  // Android lifts the dock above the keyboard, where it would cover the list being searched
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subs = [Keyboard.addListener('keyboardDidShow', () => setTyping(true)), Keyboard.addListener('keyboardDidHide', () => setTyping(false))];
    return () => subs.forEach(k => k.remove());
  }, []);
  if (typing) return null;
  const push = (toValue: number) => { if (!still) Animated.spring(press, { toValue, useNativeDriver: native, speed: 40, bounciness: 4 }).start(); };

  return (
    <View pointerEvents="box-none" accessibilityRole="tablist" onLayout={e => setW(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height }}>
      {w > 0 && <Svg pointerEvents="none" width={w} height={height + FADE} style={{ position: 'absolute', left: 0, top: -FADE }}>
        <Defs><LinearGradient id="dock" x1="0" y1="0" x2="0" y2="1"><Stop offset={0} stopColor={c.bg} stopOpacity={0} /><Stop offset={(FADE + 6) / (height + FADE)} stopColor={c.bg} stopOpacity={0.97} /><Stop offset={1} stopColor={c.bg} /></LinearGradient></Defs>
        <Rect width={w} height={height + FADE} fill="url(#dock)" />
      </Svg>}
      <View style={{ flexDirection: 'row', height: H }}>
        {TABS.map(t => {
          if (!t) return (
            <View key="create" style={{ flex: 1, alignItems: 'center' }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Create" hitSlop={4} onPressIn={() => push(0)} onPressOut={() => push(1)} onPress={() => { tick(); onCreate(); }} style={{ position: 'absolute', top: (H - BUTTON) / 2 - 3, width: BUTTON, height: BUTTON, alignItems: 'center', justifyContent: 'center' }}>
                <Animated.View style={{ position: 'absolute', transform: [{ rotate: press.interpolate({ inputRange: [0, 1], outputRange: ['22.5deg', '0deg'] }) }, { scale: press.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}><SealRing size={BUTTON} /></Animated.View>
                <View style={{ zIndex: 1 }}><Icon name="add" size={24} weight={2.6} color="#2B3990" /></View>
              </Pressable>
            </View>
          );
          const [name, label, icon, color] = t;
          const on = name === active;
          const dot = name === 'messages' && unread > 0;
          return (
            <Pressable key={name} accessibilityRole="tab" accessibilityLabel={dot ? `${label}, ${unread} unread` : label} accessibilityState={{ selected: on }} onPress={() => { if (!on) { tick(); router.navigate((name === 'index' ? '/' : `/${name}`) as any); } }}
              style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingBottom: 6, opacity: pressed && !on ? 0.6 : 1 })}>
              <View><Icon name={icon} size={22} weight={on ? 2.2 : 1.8} color={on ? color : c.sub} fill={on ? color + '59' : undefined} />{dot && <View style={{ position: 'absolute', right: -4, top: -3, width: 10, height: 10, borderRadius: 5, backgroundColor: c.dot, borderWidth: 2, borderColor: c.bg }} />}</View>
              <T v="label" numberOfLines={1} maxFontSizeMultiplier={1.2} color={on ? c.text : c.sub} style={{ fontWeight: on ? '600' : '500' }}>{label}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
