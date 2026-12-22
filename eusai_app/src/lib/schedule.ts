import { dayKey, fmtDate, fmtTime, toDate } from './format';

export interface Meeting { id: string; title: string; startTime: string; endTime: string; location?: string | null; meetingLink?: string | null; attendees?: any[]; source?: string }
export interface Deadline { id: string; kind: 'task' | 'milestone'; title: string; date: string; project?: string; url: string }

/** Meetings that haven't finished yet, soonest first. */
export const nextMeetings = (all: Meeting[], days: number, now = Date.now()) => all
  .filter(m => toDate(m.endTime).getTime() > now && toDate(m.startTime).getTime() < now + days * 864e5)
  .sort((a, b) => toDate(a.startTime).getTime() - toDate(b.startTime).getTime());

/** This person's own unfinished tasks and milestones due from today, soonest first. */
export function nextDeadlines(tasks: any[], milestones: any[], meId: string, days: number, now = new Date()): Deadline[] {
  const first = dayKey(now), last = dayKey(new Date(now.getTime() + days * 864e5));
  return [
    ...tasks.filter(t => t.userId === meId && t.status !== 'DONE' && t.deadline).map(t => ({ id: t.id, kind: 'task' as const, title: t.title, date: t.deadline, project: t.project?.name, url: `/tasks/${t.id}` })),
    ...milestones.filter(m => m.owner === meId && m.status !== 'COMPLETED' && m.targetDate).map(m => ({ id: m.id, kind: 'milestone' as const, title: m.title, date: m.targetDate, project: m.project?.name, url: '/milestones' })),
  ].filter(d => { const k = dayKey(toDate(d.date)); return k >= first && k <= last; })
    .sort((a, b) => toDate(a.date).getTime() - toDate(b.date).getTime());
}

/** All-day meetings are saved as midnight to midnight. */
export const allDay = (m: Meeting) => toDate(m.endTime).getTime() - toDate(m.startTime).getTime() >= 23.9 * 36e5;

/** "Now", "In 12 min", "Today, 3:00 PM", "Tomorrow, 10:00 AM" or the date. */
export function startsWhen(m: Meeting, now = Date.now()) {
  const d = toDate(m.startTime);
  const whole = allDay(m);
  const mins = Math.ceil((d.getTime() - now) / 60000);
  if (mins <= 0) return whole ? 'Today, all day' : 'Happening now';
  if (mins < 60 && !whole) return `In ${mins} min`;
  const day = dayKey(d);
  const name = day === dayKey(new Date(now)) ? 'Today' : day === dayKey(new Date(now + 864e5)) ? 'Tomorrow' : fmtDate(d).split(' ').slice(0, 2).join(' ');
  return `${name}, ${whole ? 'all day' : fmtTime(d)}`;
}
