import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, clearToken, loadToken, saveToken, setUnauthorizedHandler } from './api';

export interface User { id: string; email: string; name: string | null; role: string; image?: string | null }
interface AuthValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}
const Ctx = createContext<AuthValue>(null as any);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const signOut = async () => { await clearToken(); setUser(null); };

  useEffect(() => {
    setUnauthorizedHandler(() => { clearToken(); setUser(null); });
    (async () => {
      if (await loadToken()) {
        try { setUser(await api<User>('/api/me')); } catch { await clearToken(); }
      }
      setLoading(false);
    })();
  }, []);

  const signIn = async (email: string, password: string) => {
    const r = await api<{ token: string; user: User }>('/api/auth/mobile/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
    await saveToken(r.token);
    setUser(r.user);
  };

  return <Ctx.Provider value={{ user, loading, signIn, signOut }}>{children}</Ctx.Provider>;
}
