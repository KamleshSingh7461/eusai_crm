export const humanize = (s?: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace(/_/g, ' ') : '');
const pad = (n: number) => String(n).padStart(2, '0');
/** The day this many days from today (negative for the past). */
export const dayFromNow = (days: number) => dayKey(new Date(Date.now() + days * 864e5));
export const ageMs = (d: string) => Date.now() - new Date(d).getTime();
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Date-only strings are read as local days so they never shift across time zones. */
export const toDate = (v: string | Date) => {
  if (v instanceof Date) return v;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(v);
};
export const fmtDate = (v?: string | Date | null) => {
  if (!v) return '—';
  const d = toDate(v);
  return isNaN(d.getTime()) ? '—' : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
export const fmtTime = (v: string | Date) => { const d = toDate(v); const h = d.getHours(); return `${h % 12 || 12}:${pad(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`; };
export const fmtDateTime = (v?: string | Date | null) => (v ? `${fmtDate(v)}, ${fmtTime(v)}` : '—');
export const ago = (v: string | Date) => {
  const s = (Date.now() - toDate(v).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return s < 604800 ? `${Math.floor(s / 86400)}d ago` : fmtDate(v);
};
/** Rupees with Indian digit grouping. */
export const money = (v: unknown) => {
  const n = Math.round(Number(v) || 0);
  const s = String(Math.abs(n));
  const head = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${n < 0 ? '-' : ''}₹${head ? `${head},` : ''}${s.slice(-3)}`;
};
export const isPast = (v?: string | null) => !!v && toDate(v).getTime() < Date.now();
export const PRIORITY: Record<number, string> = { 1: 'LOW', 2: 'MEDIUM', 3: 'HIGH' };
export const opts = (...values: string[]) => values.map(value => ({ value, label: humanize(value) }));
/** Reports open at 5 PM India time, whatever the phone's own time zone is. */
export const reportWindowOpen = (now = new Date()) => new Date(now.getTime() + 330 * 60000).getUTCHours() >= 17;

/** "3 days late", "Due today", "Tomorrow" or the date, as the web dashboards word it. */
export const due = (v?: string | null) => {
  if (!v) return { text: 'No date', late: false };
  const day = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const n = day(toDate(v)) - day(new Date());
  if (n < 0) return { text: `${-n} day${n === -1 ? '' : 's'} late`, late: true };
  return { text: n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : `Due ${fmtDate(v).split(' ').slice(0, 2).join(' ')}`, late: false };
};
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
export const todayLabel = () => `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()]}, ${fmtDate(new Date()).split(' ').slice(0, 2).join(' ')}`;
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Quotes every value, and stops spreadsheets from running text that looks like a formula.
const cell = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export const csv = (rows: unknown[][]) => rows.map(r => r.map(cell).join(',')).join('\n');

/** For message lists: the time today, "Yesterday", the weekday this week, then the date. */
export const shortTime = (v: string) => {
  const d = toDate(v), key = dayKey(d);
  if (key === dayFromNow(0)) return fmtTime(d);
  if (key === dayFromNow(-1)) return 'Yesterday';
  if (key > dayFromNow(-7)) return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
  return fmtDate(d).split(' ').slice(0, 2).join(' ');
};
export const dayName = (v: string) => { const k = dayKey(toDate(v)); return k === dayFromNow(0) ? 'Today' : k === dayFromNow(-1) ? 'Yesterday' : fmtDate(v); };
