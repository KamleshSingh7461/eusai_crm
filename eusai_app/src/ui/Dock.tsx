import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Scallop, tick } from './brand';
import { Icon, type IconName } from './icons';
import { c, T } from './theme';

/** Each tab has its own colour when it is open. */
const TABS: ([name: string, label: string, icon: IconName, color: string] | null)[] = [['index', 'Home', 'home', c.orange], ['tasks', 'Tasks', 'checkbox', c.blue], null, ['messages', 'Messages', 'chatbubble', c.green], ['menu', 'More', 'grid', c.pink]];
const native = Platform.OS !== 'web';
const H = 62, BUTTON = 60, RISE = 27;
/** Space the dock takes at the bottom of a tab screen, above the phone's own bar. */
export const DOCK = H;

/** The top edge: straight, with a smooth dip in the middle for the Create button. */
const edge = (w: number) => { const m = w / 2; return `M0 .5H${m - 54}C${m - 36} .5 ${m - 37} 36 ${m} 36S${m + 36} .5 ${m + 54} .5H${w}`; };

export function Dock({ active, unread, onCreate }: { active: string; unread: number; onCreate: () => void }) {
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const [typing, setTyping] = useState(false);
  const [still, setStill] = useState(false);
  const [x] = useState(() => new Animated.Value(0));
  const [press] = useState(() => new Animated.Value(1));
  const placed = useRef(false);
  const slot = w / TABS.length;
  const place = Math.max(0, TABS.findIndex(t => t?.[0] === active));
  const height = H + insets.bottom;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!slot) return;
    if (still || !placed.current) x.setValue(place * slot);
    else Animated.spring(x, { toValue: place * slot, useNativeDriver: native, speed: 20, bounciness: 2 }).start();
    placed.current = true;
  }, [place, slot, still, x]);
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
      {w > 0 && <>
        <Svg width={w} height={height} style={StyleSheet.absoluteFill}>
          <Path d={`${edge(w)}V${height}H0Z`} fill={c.card} />
          <Path d={edge(w)} fill="none" stroke="#3A4058" strokeWidth={1} />
        </Svg>
        {/* the marker fades while it passes the Create button */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: slot, alignItems: 'center', opacity: x.interpolate({ inputRange: [slot, slot * 1.4, slot * 2.6, slot * 3], outputRange: [1, 0, 0, 1], extrapolate: 'clamp' }), transform: [{ translateX: x }] }}>
          <View style={{ width: 28, height: 3, backgroundColor: TABS[place]?.[3], borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }} />
        </Animated.View>
      </>}
      <View style={{ flexDirection: 'row', height: H }}>
        {TABS.map(t => {
          if (!t) return (
            <View key="create" style={{ flex: 1, alignItems: 'center' }}>
              <Animated.View style={{ position: 'absolute', top: -RISE, transform: [{ scale: press }] }}>
                <Pressable accessibilityRole="button" accessibilityLabel="Create" hitSlop={6} onPressIn={() => push(0.92)} onPressOut={() => push(1)} onPress={() => { tick(); onCreate(); }} ><Scallop size={BUTTON} color={c.brand}><Icon name="add" size={26} weight={2.2} color="#fff" /></Scallop></Pressable>
              </Animated.View>
            </View>
          );
          const [name, label, icon, color] = t;
          const on = name === active;
          const dot = name === 'messages' && unread > 0;
          return (
            <Pressable key={name} accessibilityRole="tab" accessibilityLabel={dot ? `${label}, ${unread} unread` : label} accessibilityState={{ selected: on }} onPress={() => { if (!on) { tick(); router.navigate((name === 'index' ? '/' : `/${name}`) as any); } }}
              style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5, opacity: pressed && !on ? 0.6 : 1 })}>
              <View><Icon name={icon} size={22} weight={on ? 2.2 : 1.8} color={on ? color : c.sub} />{dot && <View style={{ position: 'absolute', right: -4, top: -3, width: 10, height: 10, borderRadius: 5, backgroundColor: c.dot, borderWidth: 2, borderColor: c.card }} />}</View>
              <T v="label" numberOfLines={1} maxFontSizeMultiplier={1.2} color={on ? c.text : c.sub} style={{ fontWeight: on ? '600' : '500' }}>{label}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
