import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { Button, c, IconButton, Input, Seal, T } from '@/ui';
import { ScallopEdge } from '@/ui/brand';

export default function Login() {
  const { signIn } = useAuth();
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
  return (
    <View style={{ flex: 1, backgroundColor: c.hero }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" bounces={false} contentContainerStyle={{ flexGrow: 1 }}>
          <View style={{ flex: 1, minHeight: height * 0.36, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top + 20, paddingBottom: 28, gap: 14 }}>
            <Seal size={128} />
            <View style={{ alignItems: 'center' }}><T v="display">EUSAI</T><T color={c.onHero}>Projects, people and messages</T></View>
          </View>
          <View style={{ backgroundColor: c.bg, padding: 24, paddingTop: 40, paddingBottom: insets.bottom + 28, gap: 16 }}><View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 0 }}><ScallopEdge color={c.hero} /></View>
            <View style={{ gap: 2, marginBottom: 4 }}><T v="title">Welcome back</T><T v="sub">Sign in with your work email.</T></View>
            <Input label="Email" placeholder="you@company.com" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" returnKeyType="next" onSubmitEditing={() => next.current?.focus()} />
            <View>
              <Input ref={next} label="Password" value={password} onChangeText={setPassword} secureTextEntry={hidden} autoComplete="current-password" returnKeyType="go" onSubmitEditing={submit} style={{ paddingRight: 48 }} />
              <View style={{ position: 'absolute', right: 4, bottom: 4 }}><IconButton icon={hidden ? 'eye-outline' : 'eye-off-outline'} label={hidden ? 'Show password' : 'Hide password'} color={c.sub} onPress={() => setHidden(!hidden)} /></View>
            </View>
            {!!error && <T v="sub" color={c.red} accessibilityLiveRegion="polite">{error}</T>}
            <Button title="Sign in" onPress={submit} busy={busy} disabled={!email || !password} />
            <Button kind="plain" title="Forgot password?" onPress={() => router.push('/forgot')} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
