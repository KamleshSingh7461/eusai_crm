import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { Geist_700Bold } from '@expo-google-fonts/geist/700Bold';
import { AuthProvider, useAuth } from '@/lib/auth';
import { Button, c, Seal, T } from '@/ui';
import { ToastHost } from '@/ui/brand';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { user, loading, offline, retry } = useAuth();
  if (loading || offline) return (
    <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 20 }}>
      <Seal size={112} />
      {loading ? <ActivityIndicator color={c.accent} /> : <><T v="h2">Can&apos;t reach EUSAI</T><T v="sub" style={{ textAlign: 'center' }}>You&apos;re still signed in. Check your connection and try again.</T><Button title="Try again" icon="refresh" onPress={retry} /></>}
    </View>
  );
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Protected guard={!!user}><Stack.Screen name="(app)" /></Stack.Protected>
      <Stack.Screen name="google" />
      <Stack.Protected guard={!user}><Stack.Screen name="login" /><Stack.Screen name="forgot" /></Stack.Protected>
    </Stack>
  );
}

export default function Layout() {
  const [ready, failed] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold });
  useEffect(() => { if (ready || failed) SplashScreen.hideAsync().catch(() => {}); }, [ready, failed]);
  if (!ready && !failed) return null;
  return <AuthProvider><StatusBar style="light" /><View style={{ flex: 1, backgroundColor: c.bg }}><Root /><ToastHost /></View></AuthProvider>;
}
