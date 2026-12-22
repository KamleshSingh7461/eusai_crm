import React, { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { openLink } from '@/lib/pick';
import { Button, c, IconButton, Input, Seal, T } from '@/ui';

export default function Login() {
  const { signIn, signInWithGoogle } = useAuth();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const next = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    if (!email || !password) return;
    setBusy(true); setError('');
    try { await signIn(email, password); } catch (e: any) { setError(e.message); setBusy(false); }
  };
  const [google, setGoogle] = useState(false);
  const withGoogle = async () => {
    setGoogle(true); setError('');
    try { if (await signInWithGoogle()) return; } catch (e: any) { setError(e.message); }
    setGoogle(false);
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" bounces={false} contentContainerStyle={{ flexGrow: 1 }}>
          <View style={{ flex: 1, minHeight: height * 0.3, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top + 16, paddingBottom: 12, gap: 12 }}>
            <Seal size={112} />
            <View style={{ alignItems: 'center' }}><T v="display">EUSAI</T><T color={c.onHero}>Projects, people and messages</T></View>
          </View>
          <View style={{ backgroundColor: c.bg, padding: 24, paddingTop: 20, paddingBottom: insets.bottom + 16, gap: 14 }}>
            <View style={{ gap: 2, marginBottom: 4 }}><T v="title">Welcome back</T><T v="sub">Sign in with your work account.</T></View>
            {!!error && <T v="sub" color={c.red} accessibilityLiveRegion="polite">{error}</T>}
            <Pressable accessibilityRole="button" accessibilityLabel="Continue with Google" accessibilityState={{ busy: google }} disabled={google || busy} onPress={withGoogle} style={({ pressed }) => ({ height: 50, borderRadius: 12, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, opacity: pressed || busy ? 0.8 : 1 })}>
              {google ? <ActivityIndicator color="#1F1F1F" /> : <><GoogleMark /><T color="#1F1F1F" style={{ fontWeight: '600' }}>Continue with Google</T></>}
            </Pressable>
            <T v="small" style={{ textAlign: 'center' }}>or use your email and password</T>
            <Input label="Email" placeholder="you@company.com" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" returnKeyType="next" onSubmitEditing={() => next.current?.focus()} />
            <View>
              <Input ref={next} label="Password" value={password} onChangeText={setPassword} secureTextEntry={hidden} autoComplete="current-password" returnKeyType="go" onSubmitEditing={submit} style={{ paddingRight: 48 }} />
              <View style={{ position: 'absolute', right: 4, bottom: 4 }}><IconButton icon={hidden ? 'eye-outline' : 'eye-off-outline'} label={hidden ? 'Show password' : 'Hide password'} color={c.sub} onPress={() => setHidden(!hidden)} /></View>
            </View>
            <Button title="Sign in" onPress={submit} busy={busy} disabled={!email || !password || google} />
            <Button kind="plain" title="Forgot password?" onPress={() => router.push('/forgot')} />
            <View style={{ flexDirection: 'row', justifyContent: 'center' }}><Button small kind="plain" title="Privacy policy" onPress={() => openLink('/privacy')} /><Button small kind="plain" title="Help" onPress={() => openLink('/support')} /></View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// Google's own logo and colours, as its sign-in button rules require.
const GoogleMark = () => (
  <Svg width={20} height={20} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </Svg>
);
