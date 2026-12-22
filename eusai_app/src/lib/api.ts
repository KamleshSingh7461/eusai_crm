import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Set EXPO_PUBLIC_API_URL in .env (see .env.example). A phone needs your computer's LAN address, not localhost.
// The web build is only used for checking screens, and is served from the same origin as the API.
export const API_URL = Platform.OS === 'web' ? '' : (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/$/, '');
const TOKEN_KEY = 'eusai_token';

// SecureStore has no web version. Web is a development aid, so the token only lives for the browser tab.
const store = Platform.OS === 'web'
  ? {
      get: async () => sessionStorage.getItem(TOKEN_KEY),
      set: async (t: string) => sessionStorage.setItem(TOKEN_KEY, t),
      del: async () => sessionStorage.removeItem(TOKEN_KEY),
    }
  : {
      get: () => SecureStore.getItemAsync(TOKEN_KEY),
      set: (t: string) => SecureStore.setItemAsync(TOKEN_KEY, t),
      del: () => SecureStore.deleteItemAsync(TOKEN_KEY),
    };

let token: string | null = null;
let onUnauthorized: () => void = () => {};
let onWrite: (path: string) => void = () => {};
/** Called after anything is saved, so reminders can follow the change. */
export const setWriteHandler = (fn: (path: string) => void) => { onWrite = fn; };

export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };
export const loadToken = async () => (token = await store.get());
export const saveToken = async (t: string) => { token = t; await store.set(t); };
export const clearToken = async () => { token = null; await store.del(); };
export const authHeaders = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: any) { super(message); }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let res: Response;
  const sentToken = token;
  try {
    res = await fetch(API_URL + path, init);
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  const body = await res.json().catch(() => null);
  // only end the session if the token that was refused is still the current one
  if (res.status === 401 && sentToken && sentToken === token) onUnauthorized();
  if (!res.ok) throw new ApiError(res.status, body?.message || body?.error || `Something went wrong (${res.status}).`, body);
  if (init.method) onWrite(path);
  return body as T;
}

export const api = <T = any>(path: string) => request<T>(path, { headers: authHeaders() });

export const send = <T = any>(method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: unknown) =>
  request<T>(path, {
    method,
    headers: { ...authHeaders(), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export interface PickedFile { uri: string; name: string; mimeType?: string; file?: Blob }

export async function uploadFile<T = any>(path: string, f: PickedFile, fields: Record<string, string> = {}) {
  const form = new FormData();
  if (Platform.OS === 'web') form.append('file', f.file ?? (await (await fetch(f.uri)).blob()), f.name);
  else form.append('file', { uri: f.uri, name: f.name, type: f.mimeType || 'application/octet-stream' } as any);
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  return request<T>(path, { method: 'POST', headers: authHeaders(), body: form });
}

/** Turns a server path such as /uploads/x.png into a full address. */
export const fileUrl = (u?: string | null) => (!u ? undefined : u.startsWith('/') ? API_URL + u : u);
