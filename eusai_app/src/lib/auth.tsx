import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError, clearToken, loadToken, saveToken, send, setUnauthorizedHandler } from './api';
import { googleSignIn } from './google';
import { stopNotifications } from './reminders';
import { accessFor, type Access } from './roles';

export interface User { id: string; email: string; name: string | null; role: string; image?: string | null }
interface AuthValue {
  user: User | null;
  access: Access;
  loading: boolean;
  offline: boolean;
  retry: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<boolean>;
  signOut: () => Promise<void>;
}
const Ctx = createContext<AuthValue>(null as any);
export const useAuth = () => useContext(Ctx);
/** The signed-in person. Only use on screens behind sign-in. */
export const useMe = () => useAuth().user as User;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isHr, setIsHr] = useState(false);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  const end = useCallback(async () => { await clearToken(); setIsHr(false); setUser(null); }, []);
  const signOut = useCallback(async () => { await stopNotifications(true); await end(); }, [end]);

  // Directors manage employee IDs everywhere; anyone else only if a Director made them HR for a company.
  const enter = useCallback(async (u: User) => {
    const hr = await api('/api/employees/access').then(d => !!d?.canManage).catch(() => false);
    setIsHr(hr);
    setUser({ ...u, role: String(u.role || 'EMPLOYEE').toUpperCase() });
  }, []);

  const restore = useCallback(async () => {
    if (await loadToken()) {
      try { await enter(await api<User>('/api/me')); }
      catch (e) {
        // being offline must not sign anyone out
        if (e instanceof ApiError && (e.status === 401 || e.status === 404)) await clearToken();
        else setOffline(true);
      }
    }
    setLoading(false);
  }, [enter]);
  const retry = useCallback(() => { setLoading(true); setOffline(false); return restore(); }, [restore]);

  useEffect(() => { setUnauthorizedHandler(() => { stopNotifications(false); end(); }); }, [end]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the saved token has been read
  useEffect(() => { restore(); }, [restore]);

  const signIn = useCallback(async (email: string, password: string) => {
    const r = await send<{ token: string; user: User }>('POST', '/api/auth/mobile/login', { email: email.trim().toLowerCase(), password });
    await saveToken(r.token);
    await enter(r.user);
  }, [enter]);

  /** False when the person closed the Google page without signing in. */
  const signInWithGoogle = useCallback(async () => {
    const r = await googleSignIn();
    if (!r) return false;
    await saveToken(r.token);
    await enter(r.user);
    return true;
  }, [enter]);

  const access = useMemo(() => accessFor(user?.role, isHr), [user?.role, isHr]);
  return <Ctx.Provider value={{ user, access, loading, offline, retry, signIn, signInWithGoogle, signOut }}>{children}</Ctx.Provider>;
}
