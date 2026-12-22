import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { send } from '@/lib/api';
import { Button, c, Input, Screen, Seal, T, toast } from '@/ui';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn: () => Promise<void>) => { setBusy(true); setError(''); try { await fn(); } catch (e: any) { setError(e.message); } setBusy(false); };
  const address = email.trim().toLowerCase();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen>
        <View style={{ marginTop: 28, marginBottom: 8 }}><Seal size={72} /></View><T v="title">Reset password</T>
        <T v="sub">{sent ? 'If that email has an account, a code is on its way. Enter it below.' : "We'll email you a code."}</T>
        <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" editable={!sent} />
        {sent && <><Input label="Code" value={token} onChangeText={setToken} keyboardType="number-pad" autoComplete="one-time-code" /><Input label="New password" value={newPassword} onChangeText={setPassword} secureTextEntry autoComplete="new-password" /></>}
        {!!error && <T v="sub" color={c.red}>{error}</T>}
        {sent
          ? <Button title="Set new password" busy={busy} disabled={!token || newPassword.length < 8} onPress={() => run(async () => { await send('POST', '/api/auth/password/reset', { email: address, token: token.trim(), newPassword }); toast('Password updated. Sign in with your new password.'); router.back(); })} />
          : <Button title="Send code" busy={busy} disabled={!email} onPress={() => run(async () => { await send('POST', '/api/auth/otp/send', { email: address, type: 'RESET' }); setSent(true); })} />}
        <Button kind="plain" title="Back to sign in" onPress={() => router.back()} />
      </Screen>
    </SafeAreaView>
  );
}
