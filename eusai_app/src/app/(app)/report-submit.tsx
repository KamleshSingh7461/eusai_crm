import { useEffect, useRef, useState } from 'react';
import { Switch } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { dayKey, fmtDate, reportWindowOpen } from '@/lib/format';
import { attempt, Button, c, Input, toast, Notice, Row, Screen, Select, T } from '@/ui';
import { useOptions } from '@/ui/forms';

export default function ReportSubmit() {
  const { access } = useAuth();
  const today = dayKey(new Date());
  const q = useApi(`/api/reports/daily?type=my&date=${today}`);
  const holidays = useApi(`/api/holidays?from=${today}&to=${today}`);
  const projects = useOptions('/api/projects');
  const [f, set] = useState({ accomplishments: '', challenges: '', tomorrowPlan: '', tasksCompleted: '', hoursWorked: '8', utilization: '80', projectId: '' });
  const [force, setForce] = useState(false);
  const [busy, setBusy] = useState(false);
  const filled = useRef(false);
  const existing = q.data?.reports[0];
  // start from today's report if one is already in; never overwrite what's being typed
  useEffect(() => {
    if (!existing || filled.current) return;
    filled.current = true;
    set({ accomplishments: existing.accomplishments || '', challenges: existing.challenges || '', tomorrowPlan: existing.tomorrowPlan || '', tasksCompleted: String(existing.tasksCompleted), hoursWorked: String(existing.hoursWorked), utilization: String(existing.utilization), projectId: existing.projectId || '' });
  }, [existing]);
  const up = (p: Partial<typeof f>) => { filled.current = true; set({ ...f, ...p }); };
  const open = reportWindowOpen();
  const submit = async () => {
    setBusy(true);
    const ok = await attempt(() => send('POST', '/api/reports/daily', { ...f, tasksCompleted: Number(f.tasksCompleted) || 0, hoursWorked: Number(f.hoursWorked) || 0, forceSubmission: force }));
    setBusy(false);
    if (ok) { toast(existing ? 'Report updated' : 'Report submitted'); router.back(); }
  };
  return (
    <Screen q={q}>
      <T v="title">{fmtDate(new Date())}</T>
      {holidays.data?.today.reason && <Notice color={c.violet} text={`Today is a day off (${holidays.data.today.reason}), so a report isn't expected.`} />}
      {existing && <Notice color={c.green} text="Today's report is in. Submitting again updates it." />}
      {!open && <Notice color={c.amber} text="Reports are accepted from 5:00 PM to 11:59 PM IST." />}
      <Input label="What did you get done today?" multiline value={f.accomplishments} onChangeText={accomplishments => up({ accomplishments })} />
      <Input label="Any challenges?" multiline value={f.challenges} onChangeText={challenges => up({ challenges })} />
      <Input label="Plan for tomorrow" multiline value={f.tomorrowPlan} onChangeText={tomorrowPlan => up({ tomorrowPlan })} />
      <Input label="Tasks completed" keyboardType="number-pad" value={f.tasksCompleted} onChangeText={tasksCompleted => up({ tasksCompleted })} />
      <Input label="Hours worked" keyboardType="decimal-pad" value={f.hoursWorked} onChangeText={hoursWorked => up({ hoursWorked })} />
      <Input label="Utilisation (%)" keyboardType="number-pad" value={f.utilization} onChangeText={utilization => up({ utilization })} />
      <Select label="Main project" value={f.projectId} options={projects} allowNone="General operations" onChange={projectId => up({ projectId })} />
      {!open && access.manager && <Row style={{ justifyContent: 'space-between' }}><T>Submit outside the window</T><Switch accessibilityLabel="Submit outside the window" value={force} onValueChange={setForce} /></Row>}
      <Button title={existing ? 'Update report' : 'Submit report'} busy={busy} disabled={!f.accomplishments.trim() || (!open && !force)} onPress={submit} />
    </Screen>
  );
}
