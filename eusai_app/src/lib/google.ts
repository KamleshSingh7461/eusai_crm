import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { API_URL, send } from './api';
import type { User } from './auth';

/** Signs in through the CRM website's own Google sign-in. Returns null if the person closed it. */
export async function googleSignIn(): Promise<{ token: string; user: User } | null> {
  // only this phone knows the verifier, so nobody else can use the code that comes back
  const verifier = Array.from(Crypto.getRandomBytes(32), b => b.toString(16).padStart(2, '0')).join('');
  const challenge = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier);
  const back = Linking.createURL('google');
  const result = await WebBrowser.openAuthSessionAsync(`${API_URL}/mobile-signin?challenge=${challenge}&return=${encodeURIComponent(back)}`, back);
  if (result.type !== 'success') return null;
  const code = /[?&]code=([^&#]+)/.exec(result.url)?.[1];
  if (!code) throw new Error("Google sign-in didn't finish. Try again.");
  return send('POST', '/api/auth/mobile/google/exchange', { code: decodeURIComponent(code), verifier });
}
