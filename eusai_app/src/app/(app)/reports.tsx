import { useState } from 'react';
import { Share } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { useApi } from '@/lib/useApi';
import { csv, dayFromNow, dayKey, fmtDate, humanize } from '@/lib/format';
import { attempt, Badge, Button, c, Card, Chips, DateField, Empty, PersonRow, Progress, Row, Screen, Section, Stats, T } from '@/ui';

export default function Reports() {
  const { access: a } = useAuth();
  const tabs = [...(a.teamReports ? [['team', 'Team reports'], ['tracker', 'Submission tracker']] : []), ...(a.seniorReports ? [['performance', 'Performance'], ['workload', 'Workload']] : []), ...(a.submitsReports ? [['mine', 'My reports']] : [])].map(([value, label]) => ({ value, label }));
  const [tab, setTab] = useState(tabs[0]?.value);
  const head = <>{a.submitsReports && <Button icon="create-outline" title="Submit daily report" onPress={() => router.push('/report-submit')} />}<Chips value={tab} onChange={setTab} options={tabs} /></>;
  if (tab === 'performance') return <Performance head={head} />;
  if (tab === 'workload') return <Workload head={head} />;
  return <Daily key={tab} mode={tab as any} head={head} />;
}

function Daily({ mode, head }: { mode: 'team' | 'tracker' | 'mine'; head: React.ReactNode }) {
  const me = useMe();
  const [day, setDay] = useState(dayKey(new Date()));
  const q = useApi(mode === 'mine' ? `/api/reports/daily?type=my&startDate=${dayFromNow(-60)}&endDate=${dayKey(new Date())}` : `/api/reports/daily?date=${day}`);
  const team = useApi(mode === 'tracker' ? '/api/team' : null);
  const reports: any[] = (q.data?.reports || []).filter((r: any) => mode === 'mine' || r.userId !== me.id);
  const expected: any[] = (team.data?.users || []).filter((u: any) => u.id !== me.id && ['EMPLOYEE', 'INTERN', 'TEAM_LEADER', 'MANAGER'].includes(u.role));
  const sent = new Set(reports.map(r => r.userId));
  const missing = expected.filter(u => !sent.has(u.id));
  const share = () => attempt(() => Share.share({ title: `Reports ${day}`, message: csv([['Name', 'Date', 'Tasks', 'Hours', 'Project', 'Accomplishments', 'Challenges', 'Plan'], ...reports.map(r => [r.user?.name, dayKey(new Date(r.date)), r.tasksCompleted, r.hoursWorked, r.project?.name, r.accomplishments, r.challenges, r.tomorrowPlan])]) }));
  return (
    <Screen q={q}>
      {head}
      {mode !== 'mine' && <DateField label="Day" value={day} onChange={setDay} />}
      {mode === 'tracker' ? (team.loading ? null : <>
        {!!team.error && <T v="sub" color={c.red}>{team.error}</T>}
        <Stats items={[['Submitted', `${expected.length - missing.length}/${expected.length}`], ['Missing', missing.length, missing.length ? c.amber : undefined]]} />
        <Section title="Not submitted">{missing.length ? missing.map(u => <PersonRow key={u.id} p={u} onPress={() => router.push(`/person/${u.id}`)} />) : <Empty text="Everyone has reported." />}</Section>
        <Section title="Submitted">{expected.filter(u => sent.has(u.id)).map(u => <PersonRow key={u.id} p={u} onPress={() => router.push(`/person/${u.id}`)} />)}</Section>
      </>) : <>
        {mode === 'team' && reports.length > 0 && <Button kind="plain" icon="share-outline" title="Share as CSV" onPress={share} />}
        {reports.map(r => <Card key={r.id}><Row style={{ justifyContent: 'space-between' }}><T style={{ fontWeight: '600', flex: 1 }}>{mode === 'mine' ? fmtDate(r.date) : r.user?.name}</T><T v="small">{r.tasksCompleted} tasks · {r.hoursWorked}h</T></Row>{r.project && <T v="small">{r.project.name}</T>}<T>{r.accomplishments}</T>{!!r.challenges && <T v="sub" color={c.amber}>Challenges: {r.challenges}</T>}{!!r.tomorrowPlan && <T v="sub">Next: {r.tomorrowPlan}</T>}</Card>)}
        {!reports.length && <Empty text={mode === 'mine' ? 'No reports in the last 60 days.' : `No reports for ${fmtDate(day)}.`} />}
      </>}
    </Screen>
  );
}

function Performance({ head }: { head: React.ReactNode }) {
  const [period, setPeriod] = useState('month');
  const q = useApi(`/api/reports/performance?period=${period}`);
  const k = useApi('/api/reports/kpi').data;
  return (
    <Screen q={q}>
      {head}
      {k && <Stats items={[['Tasks completed', `${k.tasks.completionRate}%`], ['Overdue tasks', k.tasks.overdue, k.tasks.overdue ? c.red : undefined], ['Done in 7 days', k.team.velocity], ['Active issues', k.team.activeIssues]]} />}
      <Chips value={period} onChange={setPeriod} options={[{ value: 'week', label: '7 days' }, { value: 'month', label: '30 days' }, { value: 'quarter', label: '90 days' }]} />
      {(q.data?.employeePerformance || []).map((p: any) => <Card key={p.userId} onPress={() => router.push(`/person/${p.userId}`)}><Row style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>{p.user.name}</T><T style={{ fontWeight: '600' }}>{p.avgPerformance}</T></Row><Progress value={p.avgPerformance} color={p.avgPerformance >= 70 ? c.green : c.amber} /><T v="small">{p.avgTasksPerWeek} tasks and {p.avgHoursPerWeek}h a week</T></Card>)}
      {!q.data?.employeePerformance.length && <Empty text="No weekly reports in this period." />}
      {k?.departments.length > 0 && <Section title="Departments">{k.departments.map((d: any) => <Card key={d.name}><Row style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>{humanize(d.name)}</T><T v="sub">{d.avgEfficiency}% · {d.headcount} people</T></Row><Progress value={d.avgEfficiency} /></Card>)}</Section>}
      {k?.risks.length > 0 && <Section title="Top risks">{k.risks.map((r: any) => <Card key={r.id}><Row style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>{r.title}</T><Badge value={r.severity} /></Row><T v="small">{r.source}</T></Card>)}</Section>}
    </Screen>
  );
}

function Workload({ head }: { head: React.ReactNode }) {
  const q = useApi('/api/reports/resources');
  return (
    <Screen q={q}>{head}{q.data && <>
      <Stats items={[['Active tasks', q.data.stats.totalActiveTasks], ['Overdue', q.data.stats.totalOverdue, q.data.stats.totalOverdue ? c.red : undefined], ['Average load', `${q.data.stats.avgUtilization}%`]]} />
      {q.data.team.map((p: any) => <Card key={p.id} onPress={() => router.push(`/person/${p.id}`)}><Row style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>{p.name}</T><T v="small">{p.metrics.activeTasks} tasks · {p.metrics.overdue} overdue</T></Row><Progress value={p.metrics.utilization} color={p.metrics.utilization > 80 ? c.red : undefined} /></Card>)}
    </>}</Screen>
  );
}
