import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, T } from './theme';

const native = Platform.OS !== 'web';
/** A short sheet that is only as tall as what's in it. Drag it down, or tap outside, to close it.
 *  `onClosed` runs once it has gone, which is when iOS allows another sheet or picker to open. */
export function BottomSheet({ open, title, onClose, onClosed, children }: { open: boolean; title?: string; onClose: () => void; onClosed?: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [shown, setShown] = useState(open);
  const [v] = useState(() => new Animated.Value(0)); // 0 hidden, 1 open
  const latest = useRef({ onClose, onClosed });
  useEffect(() => { latest.current = { onClose, onClosed }; });
  if (open && !shown) setShown(true);

  useEffect(() => {
    if (!shown) return;
    let live = true;
    const gone = () => { if (!live) return; setShown(false); setTimeout(() => latest.current.onClosed?.(), 60); };
    AccessibilityInfo.isReduceMotionEnabled().then(still => {
      if (!live) return;
      if (still) { v.setValue(open ? 1 : 0); if (!open) gone(); }
      else if (open) Animated.spring(v, { toValue: 1, useNativeDriver: native, speed: 18, bounciness: 2 }).start();
      else Animated.timing(v, { toValue: 0, duration: 170, useNativeDriver: native }).start(({ finished }) => { if (finished) gone(); });
    });
    return () => { live = false; };
  }, [open, shown, v]);

  // eslint-disable-next-line react-hooks/refs -- only read while dragging, never while drawing
  const [pan] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 4,
    onPanResponderMove: (_, g) => v.setValue(1 - Math.max(0, g.dy) / 420),
    onPanResponderRelease: (_, g) => { if (g.dy > 90 || g.vy > 0.8) latest.current.onClose(); else Animated.spring(v, { toValue: 1, useNativeDriver: native, bounciness: 2 }).start(); },
    onPanResponderTerminate: () => Animated.spring(v, { toValue: 1, useNativeDriver: native, bounciness: 2 }).start(),
  }));

  if (!shown) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }} accessibilityViewIsModal>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6], extrapolate: 'clamp' }) }]}><Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={{ flex: 1 }} /></Animated.View>
        <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [420, 0], extrapolateLeft: 'extend', extrapolateRight: 'clamp' }) }], width: '100%', maxWidth: 560, maxHeight: height * 0.86, alignSelf: 'center', backgroundColor: c.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: Math.max(insets.bottom, 16) }}>
          <View {...pan.panHandlers} style={{ paddingTop: 10, paddingBottom: title ? 14 : 10, paddingHorizontal: 20, gap: 14 }}>
            <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#43464D' }} />
            {!!title && <T v="h2" accessibilityRole="header">{title}</T>}
          </View>
          <ScrollView bounces={false} style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
