import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from './api';

const mounted = new Set<() => Promise<void>>();
/** Reloads everything on screen, after something was created from the Create button. */
export const refreshAll = async () => { await Promise.all([...mounted].map(fn => fn())); };

/** Loads a route when the screen comes into view, and again on pull-to-refresh. Pass null to skip.
 *  `keep` goes on showing the last data while a changed route loads, for lists that grow. */
export function useApi<T = any>(path: string | null, pollMs?: number, keep = false) {
  const [state, setState] = useState<{ path: string | null; data?: T; error?: string }>({ path });
  const latest = useRef(path);
  useEffect(() => { latest.current = path; }, [path]);

  const reload = useCallback(async () => {
    if (!path) return;
    try {
      const data = await api<T>(path);
      if (latest.current === path) setState({ path, data });
    } catch (e: any) {
      if (latest.current === path) setState(s => ({ path, data: keep || s.path === path ? s.data : undefined, error: e.message }));
    }
  }, [path, keep]);

  const asked = useRef<string | null>(null);
  useFocusEffect(useCallback(() => {
    latest.current = path;
    asked.current = path;
    reload();
    mounted.add(reload);
    const t = pollMs ? setInterval(reload, pollMs) : undefined;
    return () => { mounted.delete(reload); clearInterval(t); };
  }, [reload, pollMs, path]));
  // After a blocked link is sent back to Home the focus event never arrives, so load on arrival too.
  useEffect(() => { if (asked.current !== path) { asked.current = path; reload(); } }, [path, reload]);

  const current = keep || state.path === path;
  return { data: current ? state.data : undefined, error: current ? state.error : undefined, loading: !!path && !(current && (state.data !== undefined || state.error)), reload };
}
