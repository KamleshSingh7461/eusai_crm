import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { refreshAll } from '@/lib/useApi';
import { BottomSheet } from './BottomSheet';
import { tick } from './brand';
import { c, ModuleIcon, T, toast, type IconName } from './index';
import { ExpenseForm, IssueForm, MilestoneForm, ProjectForm, TaskForm } from './forms';
import { MeetingForm } from './MeetingForm';
import { SpaceForm } from './SpaceForm';
import { dayFromNow } from '@/lib/format';

type Kind = 'task' | 'milestone' | 'project' | 'space' | 'issue' | 'meeting' | 'expense';

/** The Create button's menu. It only lists what this person's role may create. */
export function Create({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { access: a } = useAuth();
  const [kind, setKind] = useState<Kind | null>(null);
  const next = useRef<(() => void) | null>(null);
  const items: [Kind | 'report', string, IconName, boolean][] = [
    ['task', 'Task', 'checkbox', a.assignWork],
    ['meeting', 'Meeting', 'videocam', true],
    ['report', 'Daily report', 'document-text', a.submitsReports || a.manager],
    ['milestone', 'Milestone', 'flag', a.assignWork],
    ['project', 'Project', 'briefcase', a.createProject],
    ['issue', 'Issue', 'warning', true],
    ['expense', 'Expense', 'wallet', !a.readOnly],
    ['space', 'Department', 'business', a.createDepartment],
  ];
  const close = () => setKind(null);
  const done = (what: string) => () => { toast(what); refreshAll(); };
  return <>
    <BottomSheet open={open} title="Create" onClose={onClose} onClosed={() => { next.current?.(); next.current = null; }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, rowGap: 6 }}>
        {items.filter(i => i[3]).map(([k, title, icon]) => (
          <Pressable key={k} accessibilityRole="button" accessibilityLabel={title} onPress={() => { tick(); next.current = () => (k === 'report' ? router.push('/report-submit') : setKind(k)); onClose(); }}
            style={({ pressed }) => ({ width: '25%', alignItems: 'center', gap: 8, paddingVertical: 12, borderRadius: 14, backgroundColor: pressed ? c.raised : 'transparent' })}>
            <ModuleIcon icon={icon} size={30} />
            <T v="small" color={c.soft} numberOfLines={1} style={{ fontWeight: '500' }}>{title}</T>
          </Pressable>
        ))}
      </View>
    </BottomSheet>
    {kind === 'task' && <TaskForm onClose={close} onDone={done('Task created')} />}
    {kind === 'milestone' && <MilestoneForm onClose={close} onDone={done('Milestone created')} />}
    {kind === 'project' && <ProjectForm onClose={close} onDone={done('Project created')} />}
    {kind === 'issue' && <IssueForm onClose={close} onDone={done('Issue reported')} />}
    {kind === 'expense' && <ExpenseForm onClose={close} onDone={done('Expense sent for approval')} />}
    {kind === 'space' && <SpaceForm onClose={close} onDone={done('Department created')} />}
    {kind === 'meeting' && <MeetingForm day={dayFromNow(0)} onClose={close} onDone={done('Meeting scheduled')} />}
  </>;
}
