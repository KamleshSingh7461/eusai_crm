import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, Tabs } from 'expo-router';
import { useMe } from '@/lib/auth';
import { isUnread, loadSeen, useSeen } from '@/lib/chat';
import { useApi } from '@/lib/useApi';
import { c, IconButton, Lockup, T } from '@/ui';
import { Create } from '@/ui/Create';
import { Dock } from '@/ui/Dock';

function Actions() {
  const { data } = useApi('/api/notifications', 60000);
  const n = data?.unreadCount || 0;
  return (
    <View style={{ flexDirection: 'row', paddingRight: 8 }}>
      <IconButton icon="search" label="Search" onPress={() => router.push('/search')} />
      <View><IconButton icon="notifications-outline" label={n ? `Alerts, ${n} unread` : 'Alerts'} onPress={() => router.push('/alerts')} />
        {n > 0 && <View pointerEvents="none" style={{ position: 'absolute', right: 2, top: 2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: c.amber, alignItems: 'center', justifyContent: 'center' }}><T v="label" color="#1A1D29" style={{ fontWeight: '700' }}>{n > 99 ? '99+' : n}</T></View>}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const [creating, setCreating] = useState(false);
  const me = useMe();
  const seen = useSeen();
  const chats = useApi('/api/chat/channels', 30000);
  useEffect(() => { loadSeen(me.id); }, [me.id]);
  const unread = (chats.data?.channels || []).filter((ch: any) => isUnread(ch, me.id, seen)).length;
  return <>
    <Tabs tabBar={p => <Dock active={p.state.routes[p.state.index].name} unread={unread} onCreate={() => setCreating(true)} />} screenOptions={{
      headerStyle: { backgroundColor: c.bg, borderBottomWidth: 0 }, headerShadowVisible: false, sceneStyle: { backgroundColor: c.bg }, headerTitleAlign: 'left',
      headerTitle: p => <T v="display" maxFontSizeMultiplier={1.1} accessibilityRole="header" style={{ marginLeft: 4 }}>{p.children}</T>, headerRight: Actions,
    }}>
      <Tabs.Screen name="index" options={{ title: 'Home', headerTitle: () => <View style={{ marginLeft: 4 }}><Lockup /></View> }} />
      <Tabs.Screen name="tasks" options={{ title: 'Tasks' }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages' }} />
      <Tabs.Screen name="menu" options={{ title: 'More' }} />
    </Tabs>
    <Create open={creating} onClose={() => setCreating(false)} />
  </>;
}
