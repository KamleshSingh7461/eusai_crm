import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth';
import { colors } from '../theme';

export default function MoreScreen() {
  const { user, signOut } = useAuth();
  return (
    <View style={s.wrap}>
      <Text style={s.name}>{user?.name || user?.email}</Text>
      <Text style={s.muted}>{user?.email} · {user?.role}</Text>
      <Pressable style={s.btn} onPress={signOut}><Text style={s.btnText}>Sign out</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 6 },
  name: { color: colors.text, fontSize: 20, fontWeight: '700' },
  muted: { color: colors.muted },
  btn: { marginTop: 24, borderColor: colors.danger, borderWidth: 1, borderRadius: 12, padding: 14, alignItems: 'center' },
  btnText: { color: colors.danger, fontWeight: '700' },
});
