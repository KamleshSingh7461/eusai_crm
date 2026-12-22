import * as SecureStore from 'expo-secure-store';

// Set EXPO_PUBLIC_API_URL in .env (see .env.example). Use your computer's LAN address for local testing.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/$/, '');
const TOKEN_KEY = 'eusai_token';

let token: string | null = null;
let onUnauthorized: () => void = () => {};

export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };
export const loadToken = async () => (token = await SecureStore.getItemAsync(TOKEN_KEY));
export const saveToken = async (t: string) => { token = t; await SecureStore.setItemAsync(TOKEN_KEY, t); };
export const clearToken = async () => { token = null; await SecureStore.deleteItemAsync(TOKEN_KEY); };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(API_URL + path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && token) onUnauthorized();
  if (!res.ok) throw new ApiError(res.status, body?.error || `Request failed (${res.status})`);
  return body as T;
}
