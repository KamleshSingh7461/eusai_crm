import { useEffect } from 'react';
import { AppState } from 'react-native';
import { setWriteHandler } from '@/lib/api';
import { useAuth, useMe } from '@/lib/auth';
import { openWebPath } from '@/lib/links';
import { listen, permission, registerPush, syncReminders } from '@/lib/reminders';

/** Keeps this phone's reminders and push registration up to date while someone is signed in. */
export function NotificationHost() {
  const { access } = useAuth();
  const { id } = useMe();
  const reports = access.submitsReports;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => { syncReminders({ id, reports }); };
    const start = async () => { await permission(true); sync(); registerPush(); };
    start().catch(e => console.warn('Notifications are not available:', e?.message));
    const stop = listen(openWebPath);
    const app = AppState.addEventListener('change', s => { if (s === 'active') sync(); });
    // a new meeting, a finished task or a sent report changes what to remind about
    setWriteHandler(path => { if (/^\/api\/(calendar|tasks|milestones|reports)/.test(path)) { clearTimeout(timer); timer = setTimeout(sync, 1500); } });
    return () => { stop(); app.remove(); clearTimeout(timer); setWriteHandler(() => {}); };
  }, [id, reports]);
  return null;
}
