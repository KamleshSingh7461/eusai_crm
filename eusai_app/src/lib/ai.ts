import { useEffect, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { send } from './api';
import { useMe } from './auth';

// EUSAI AI sends work data to Google Gemini, so nothing goes out until the person has agreed.
// The choice is kept on the phone, for each person who signs in.
type State = { owner: string; allowed: boolean | null }; // null: still loading
let state: State = { owner: '', allowed: null };
const watchers = new Set<() => void>();
const change = (next: State) => { state = next; watchers.forEach(fn => fn()); };
const watch = (fn: () => void) => { watchers.add(fn); return () => { watchers.delete(fn); }; };
const key = (id: string) => `ai_allowed_${id}`;

async function load(id: string) {
  if (state.owner === id) return;
  change({ owner: id, allowed: null });
  const saved = await AsyncStorage.getItem(key(id)).catch(() => null);
  if (state.owner === id && state.allowed === null) change({ owner: id, allowed: saved === '1' });
}

/** Whether this person lets EUSAI AI send data to Google, and how to change it. */
export function useAiConsent() {
  const { id } = useMe();
  const s = useSyncExternalStore(watch, () => state, () => state);
  useEffect(() => { load(id); }, [id]);
  return {
    allowed: s.owner === id ? s.allowed : null,
    setAllowed: (yes: boolean) => { change({ owner: id, allowed: yes }); (yes ? AsyncStorage.setItem(key(id), '1') : AsyncStorage.removeItem(key(id))).catch(() => {}); },
  };
}

/** The only way the app reaches the AI service. */
export async function askAi(message: string, history: { role: string; content: string }[] = []): Promise<string> {
  if (!state.allowed) throw new Error('Allow EUSAI AI first.');
  return (await send('POST', '/api/gemini/chat', { message, history })).reply;
}
