import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useMe } from '@/lib/auth';
import { due, fmtTime, plural } from '@/lib/format';
import { openLink } from '@/lib/pick';
import { allDay, nextDeadlines, nextMeetings, startsWhen, type Meeting } from '@/lib/schedule';
import { useApi } from '@/lib/useApi';
import { Button, c, Chevron, Group, Hero, Icon, IconTile, Item, Notice, Row, T } from './index';

/** Top of Home for every role: the next meeting in its own field, then the day's summary, then later meetings and work due by tomorrow. */
export function UpNext({ summary }: { summary: (follows: boolean) => React.ReactNode }) {
  const me = useMe();
  const cal = useApi<Meeting[]>('/api/calendar', 60000);
  const tasks = useApi('/api/tasks');
  const goals = useApi<any[]>('/api/milestones');
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 20000); return () => clearInterval(t); }, []);

  const [first, ...later] = nextMeetings(cal.data || [], 7, now);
  const work = nextDeadlines(tasks.data?.tasks || [], goals.data || [], me.id, 1, new Date(now));
  const live = !!first && new Date(first.startTime).getTime() <= now;
  const [clock, half] = first && !allDay(first) ? fmtTime(first.startTime).split(' ') : ['All day', ''];
  return <>
    {first && (
      <Hero color={c.meeting} art>
        <View><T v="h2" color={live ? '#8CF5C4' : '#FFD98A'}>{startsWhen(first, now)}</T>
          <Row style={{ alignItems: 'baseline', gap: 6 }}><T style={{ fontSize: 64, lineHeight: 70, fontWeight: '700', letterSpacing: -3 }} maxFontSizeMultiplier={1.2}>{clock}</T>{!!half && <T v="title">{half}</T>}</Row></View>
        <View style={{ gap: 2 }}><T v="title" accessibilityRole="header" numberOfLines={2}>{first.title}</T>
          <T v="sub" numberOfLines={2}>{[allDay(first) ? null : `Until ${fmtTime(first.endTime)}`, first.location, first.attendees?.length ? plural(first.attendees.length, 'person', 'people') : null].filter(Boolean).join(' · ')}</T></View>
        <Row>{!!first.meetingLink && <Button icon="videocam" title="Join meeting" onPress={() => openLink(first.meetingLink!)} />}<Button kind="plain" title="All meetings" onPress={() => router.push('/meetings')} /></Row>
      </Hero>
    )}
    {summary(!!first)}
    {!!cal.error && !cal.data && <Notice color={c.amber} text="Your meetings couldn't be loaded." action="Try again" onPress={cal.reload} />}
    {(later.length > 0 || work.length > 0) && <View style={{ gap: 4 }}><T v="title" accessibilityRole="header">Coming up</T><Group>
      {later.slice(0, 2).map(m => <Item key={m.id} title={m.title} sub={startsWhen(m, now)} left={<IconTile icon="videocam" />} right={<Chevron />} onPress={() => router.push('/meetings')} />)}
      {work.slice(0, 3).map(d => <Item key={d.kind + d.id} title={d.title} sub={[due(d.date).text, d.project].filter(Boolean).join(' · ')} left={<IconTile icon={d.kind === 'task' ? 'checkbox' : 'flag'} />} right={<Chevron />} onPress={() => router.push(d.kind === 'task' ? `/task/${d.id}` : '/milestones')} />)}
      {work.length > 3 && <Item title={`${work.length - 3} more due by tomorrow`} left={<View style={{ width: 42, alignItems: 'center' }}><Icon name="list" color={c.sub} /></View>} right={<Chevron />} onPress={() => router.push('/tasks')} />}
    </Group></View>}
  </>;
}
