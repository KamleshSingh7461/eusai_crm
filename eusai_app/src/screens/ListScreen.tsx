import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { colors } from '../theme';

/** A pull-to-refresh list backed by one API route. Used as the base for each module while it is built out. */
export default function ListScreen({ path, pick, title, subtitle }: {
  path: string;
  pick?: (json: any) => any[];
  title: (item: any) => string;
  subtitle?: (item: any) => string;
}) {
  const [items, setItems] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const json = await api(path);
      setItems(pick ? pick(json) : Array.isArray(json) ? json : []);
      setError('');
    } catch (e: any) { setError(e.message); setItems((cur) => cur ?? []); }
  }, [path]);

  useEffect(() => { load(); }, [load]);

  if (!items) return <View style={s.center}><ActivityIndicator color={colors.accent} /></View>;
  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 10 }}
      data={items}
      keyExtractor={(it, i) => String(it.id ?? i)}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.accent}
        onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      ListHeaderComponent={error ? <Text style={s.error}>{error}</Text> : undefined}
      ListEmptyComponent={!error ? <Text style={s.muted}>Nothing here yet.</Text> : undefined}
      renderItem={({ item }) => (
        <View style={s.card}>
          <Text style={s.title}>{title(item)}</Text>
          {!!subtitle && <Text style={s.muted}>{subtitle(item)}</Text>}
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  center: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center' },
  card: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, gap: 4 },
  title: { color: colors.text, fontWeight: '600' },
  muted: { color: colors.muted },
  error: { color: colors.danger, marginBottom: 8 },
});
