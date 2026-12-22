import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { send } from '@/lib/api';
import { due, humanize, PRIORITY } from '@/lib/format';
import { attempt, Avatar, Badge, Button, c, Card, Icon, ModuleIcon, Item, Progress, Row, T, toast, tone, type IconName } from './index';
import { askAi, useAiConsent } from '@/lib/ai';
import { AiConsent } from './AiConsent';
import { BottomSheet } from './BottomSheet';
import { Markdown } from './Markdown';

const STATUS_ICON: Record<string, IconName> = { TODO: 'ellipse-outline', IN_PROGRESS: 'play-circle', REVIEW: 'eye', DONE: 'checkmark-circle' };
export const StatusIcon = ({ status }: { status: string }) => <Icon name={STATUS_ICON[status] || 'ellipse-outline'} size={24} color={tone(status)} accessibilityLabel={humanize(status)} />;
export const Flag = ({ priority }: { priority: number }) => (priority === 3 ? <Badge value="HIGH" /> : null);

/** One task in a list. `mine` adds Start and Done, which only the person assigned may use. */
export function TaskItem({ t, mine, onChange, onDone, who = true }: { t: any; mine?: boolean; onChange?: () => void; onDone?: () => void; who?: boolean }) {
  const [busy, setBusy] = useState(false);
  const open = t.status !== 'DONE';
  const d = due(t.deadline);
  const start = async () => { setBusy(true); if (await attempt(() => send('PATCH', `/api/tasks/${t.id}`, { status: 'IN_PROGRESS' }))) { toast('Task started'); onChange?.(); } setBusy(false); };
  const project = typeof t.project === 'string' ? t.project : t.project?.name;
  return <Item title={t.title} done={!open} left={<StatusIcon status={t.status || 'TODO'} />} onPress={() => router.push(`/task/${t.id}`)}
    alert={open && d.late ? d.text : null} sub={[!open ? 'Done' : d.late ? null : d.text, who ? t.assignedTo?.name || t.assignee || 'Unassigned' : null, project].filter(Boolean).join(' · ')}
    right={<Flag priority={t.priority} />}
    below={mine && open && (onDone || t.status === 'TODO') ? <Row style={{ paddingLeft: 36 }}>{t.status === 'TODO' && <Button small kind="plain" icon="play" title="Start" busy={busy} onPress={start} />}{onDone && <Button small kind="plain" icon="checkmark" title="Done" onPress={onDone} />}</Row> : undefined} />;
}

export const ProjectCard = ({ p, right }: { p: any; right?: React.ReactNode }) => {
  const progress = p.stats?.progress ?? p.progress ?? 0;
  const late = p.stats?.tasks.overdue ?? p.overdue;
  const facts = p.stats ? `${p.stats.tasks.completed} of ${p.stats.tasks.total} tasks` : p.openTasks !== undefined ? `${p.openTasks} open tasks` : `${p.completedMilestones} of ${p.milestoneCount} milestones`;
  return (
    <Card onPress={() => router.push(`/project/${p.id}`)} style={{ gap: 14, paddingBottom: 12 }}>
      <Row style={{ alignItems: 'flex-start', gap: 14 }}><View style={{ flex: 1, gap: 4 }}><T v="title">{p.name}</T><T v="small">{[p.space?.name, p.managers?.map((m: any) => m.name).join(', ') || p.managerName].filter(Boolean).join(' · ') || due(p.endDate).text}</T></View><T v="display" color={progress >= 75 ? c.green : progress >= 40 ? c.amber : c.orange}>{progress}%</T></Row>
      <Progress value={progress} color={progress >= 75 ? c.green : progress >= 40 ? c.amber : c.orange} />
      <Row style={{ justifyContent: 'space-between' }}>{right ?? <Badge value={p.status} />}<T v="small" color={late ? c.red : undefined}>{late ? `${late} overdue · ` : ''}{facts}</T></Row>
    </Card>
  );
};
export const MilestoneItem = ({ m, onPress }: { m: any; onPress?: () => void }) => {
  const d = due(m.targetDate);
  const done = m.status === 'COMPLETED';
  return <Item title={m.title} onPress={onPress} done={done} alert={!done && d.late ? d.text : null} sub={[done ? 'Completed' : d.late ? null : d.text, m.ownerUser?.name || m.ownerName, m.university?.name || (typeof m.university === 'string' ? m.university : null)].filter(Boolean).join(' · ')}
    left={<Avatar name={m.ownerUser?.name || m.ownerName} image={m.ownerUser?.image || m.ownerImage} size={36} />} right={<View style={{ alignItems: 'flex-end', gap: 4 }}>{m.isFlagged ? <Badge label="Flagged" color={c.red} /> : <Badge value={m.status} />}{!done && <T v="small">{m.progress ?? 0}%</T>}</View>} />;
};

/** Asked for on tap, not on every visit: the summary sends dashboard data to the AI service. */
export function AiSummary() {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const { allowed, setAllowed } = useAiConsent();
  const run = async () => {
    setBusy(true);
    await attempt(async () => { setText(await askAi('SYSTEM_SUMMARY_REQUEST: Provide a brief, 3-sentence high-level executive summary of the current state based on the live data provided in your context. Focus on critical risks or standout progress.')); });
    setBusy(false);
  };
  return (
    <Card style={{ gap: 12, paddingBottom: 10 }}>
      <Row style={{ gap: 14 }}><ModuleIcon icon="sparkles" /><View style={{ flex: 1 }}><T style={{ fontWeight: '600' }}>AI summary</T>{!text && <T v="small">What stands out today, in three sentences.</T>}</View><Button small kind="plain" title={text ? 'Refresh' : 'Summarise'} busy={busy} disabled={allowed === null} onPress={() => (allowed ? run() : setAsking(true))} /></Row>
      {!!text && <Markdown text={text} />}
      <BottomSheet open={asking} onClose={() => setAsking(false)}><View style={{ paddingHorizontal: 20 }}><AiConsent onAllow={() => { setAllowed(true); setAsking(false); run(); }} onDecline={() => setAsking(false)} /></View></BottomSheet>
    </Card>
  );
}
export const PriorityBadge = ({ p }: { p: number }) => <Badge value={PRIORITY[p]} label={`${humanize(PRIORITY[p])} priority`} />;
