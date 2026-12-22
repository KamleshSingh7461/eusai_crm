import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useAuth, useMe } from '@/lib/auth';
import { refreshAll, useApi } from '@/lib/useApi';
import { send } from '@/lib/api';
import { ago, due, fmtTime, greeting, humanize, money, plural, reportWindowOpen, todayLabel } from '@/lib/format';
import { attempt, Avatar, Badge, Bars, Ring, Button, c, Card, Chips, Donut, Empty, Group, Hero, Item, Notice, Panel, PersonItem, Progress, Row, Screen, Search, T, Tiles, toast, tone, Trend, Wrap } from '@/ui';
import { CompleteForm, ExpenseForm } from '@/ui/forms';
import { AiSummary, MilestoneItem, ProjectCard, TaskItem } from '@/ui/work';
import { UpNext } from '@/ui/UpNext';

const go = (to: string) => () => router.push(to as any);

export default function Home() {
  const { access } = useAuth();
  const me = useMe();
  if (access.director || access.readOnly) return <Director />;
  if (me.role === 'MANAGER' || me.role === 'TEAM_LEADER') return <Leader isManager={me.role === 'MANAGER'} />;
  return <Employee />;
}

/** The day in one sentence, beside the number that matters most to this role. */
function Top({ value, ring, of, title, text, action, onPress, follows }: { value: number; ring: string; of?: number; title: string; text: string; action?: string; onPress?: () => void; follows: boolean }) {
  const me = useMe();
  return (
    <Hero follows={follows}>
      <T v="sub">{greeting()}, {(me.name || 'there').split(' ')[0]} · {todayLabel()}</T>
      <Row style={{ gap: 14 }}>
        <View style={{ flex: 1, gap: 8 }}><T v="display" accessibilityRole="header" maxFontSizeMultiplier={1.2}>{title}</T><T v="sub">{text}</T></View>
        <Ring value={value} total={of} size={148} label={ring}><T v="display" maxFontSizeMultiplier={1.1}>{ring}</T></Ring>
      </Row>
      {action && onPress && <Button title={action} onPress={onPress} />}
    </Hero>
  );
}

const WORKLOAD = (n: number): [string, string] => (n > 10 ? ['Heavy', c.red] : n > 5 ? ['Moderate', c.amber] : ['Light', c.green]);

function Director() {
  const q = useApi('/api/dashboard/director');
  const p = useApi('/api/users/activity');
  const [tab, setTab] = useState('overview');
  const [text, setText] = useState('');
  const d = q.data;
  const presence: any[] = p.data?.activity || [];
  const online = presence.filter(u => u.isOnline).length;
  const match = (...v: (string | undefined)[]) => v.join(' ').toLowerCase().includes(text.trim().toLowerCase());
  if (!d) return <Screen q={q} />;
  const { stats: s, charts } = d;
  const sent = Math.max(0, s.staffCount - s.missingReports);
  const months = charts.monthlyProductivity.map((x: any) => ({ label: x.name, value: x.tasks }));
  const severity = (n: string) => charts.issueSeverity.find((i: any) => i.name === n)?.value || 0;
  const SPACE = [c.accent, c.blue, c.red, c.cyan, c.green];
  return (
    <Screen q={{ ...q, reload: refreshAll }}>
      <UpNext summary={follows => <Top follows={follows} value={d.todayOff ? 100 : s.staffCount ? (sent / s.staffCount) * 100 : 100} ring={d.todayOff ? 'Off' : `${sent}/${s.staffCount}`} of={d.todayOff ? undefined : s.staffCount} title={d.todayOff ? 'No reports due today' : s.missingReports ? `${s.missingReports} still to report` : 'Everyone has reported'}
        text={d.todayOff || (s.missingReports ? 'Reports are open until 11:59\u00a0PM IST.' : 'All of today\'s reports are in.')} action="Review reports" onPress={go('/reports')} />} />
      <Chips value={tab} onChange={v => { setTab(v); setText(''); }} options={[{ value: 'overview', label: 'Overview' }, { value: 'team', label: `Staff ${d.employees.length}` }, { value: 'projects', label: `Projects ${d.projects.length}` }, { value: 'presence', label: `Online ${online}` }]} />
      {tab !== 'overview' && <Search value={text} onChange={setText} placeholder={tab === 'projects' ? 'Search projects or managers' : 'Search people'} />}

      {tab === 'overview' && <>
        <Tiles items={[
          { label: 'Active projects', value: s.activeProjects, icon: 'briefcase', color: c.blue, note: `${s.taskCompletionRate}% of tasks done`, onPress: go('/projects') },
          { label: 'Critical risks', value: s.criticalIssues, icon: 'warning', color: s.criticalIssues ? c.red : c.green, note: `${s.totalOpenIssues} open issues`, onPress: go('/issues') },
          { label: 'Staff', value: s.staffCount, icon: 'people', color: c.violet, note: `${online} online now`, onPress: () => setTab('team') },
          { label: 'Partners', value: s.partnerCount, icon: 'school', color: c.cyan, note: `${s.marketCoverage}% coverage`, onPress: go('/universities') },
        ]} />
        <AiSummary />
        <Panel title="Delivery" sub="Tasks completed each month"><Trend data={months} unit="tasks" /></Panel>
        <Panel title="Task status" sub="Every task across the organisation" action="Tasks" onAction={go('/tasks')}><Donut center="tasks" data={charts.taskStatus.map((x: any) => ({ label: humanize(x.name), value: x.value, color: tone(x.name) }))} /></Panel>
        <Panel title="Risk exposure" sub={plural(s.totalOpenIssues, 'open issue')} action="Issues" onAction={go('/issues')}><Bars data={[['CRITICAL', c.red], ['HIGH', c.orange], ['MEDIUM', c.amber], ['LOW', c.grey]].map(([n, color]) => ({ label: humanize(n), value: severity(n), color }))} /></Panel>
        <Title text="Top performers" sub="Tasks completed, last 30 days" />
        {d.topPerformers.length ? <Group>{d.topPerformers.map((u: any, i: number) => <PersonItem key={u.id} p={u} onPress={go(`/person/${u.id}`)} right={<Row><Badge label={`${u.score} done`} color={c.green} />{i === 0 && <T accessibilityLabel="First place">🏆</T>}</Row>} />)}</Group> : <Empty icon="ribbon-outline" text="Rankings appear once people complete tasks." />}
        <Panel title="Departments" sub="Open projects in each" action="All" onAction={go('/spaces')}><Bars data={d.spaceDistribution.slice(0, 5).map((x: any, i: number) => ({ label: x.name, value: x.projectCount, color: SPACE[i], onPress: go(`/space/${x.id}`) }))} /></Panel>
        {d.recentMilestones.length > 0 && <><Title text="Recent milestones" action="All" onPress={go('/milestones')} /><Group>{d.recentMilestones.slice(0, 5).map((m: any) => <Item key={m.id} title={m.title} sub={`${m.ownerName} · ${m.projectName}`} left={<Avatar name={m.ownerName} image={m.ownerImage} size={36} />} right={<Badge value={m.status} />} onPress={go('/milestones')} />)}</Group></>}
        <Title text="Latest work" action="Full feed" onPress={go('/recent')} />
        <Group>{d.globalActivity.slice(0, 7).map((t: any) => <Item key={t.id} title={t.title} sub={[t.assignedTo || 'Unassigned', t.projectName, ago(t.updatedAt)].filter(Boolean).join(' · ')} left={<Avatar name={t.assignedTo} image={t.assignedToImage} size={36} />} right={<Badge value={t.status} />} onPress={go(`/task/${t.id}`)} />)}</Group>
      </>}

      {tab === 'team' && d.employees.filter((e: any) => match(e.name, humanize(e.role))).map((e: any) => {
        const load = e.pendingTasks + e.pendingMilestones;
        const [label, color] = WORKLOAD(load);
        return <Card key={e.id} onPress={go(`/person/${e.id}`)} style={{ gap: 12 }}><Row style={{ gap: 12 }}><Avatar name={e.name} image={e.image} /><View style={{ flex: 1 }}><T style={{ fontWeight: '600' }}>{e.name}</T><T v="small">{humanize(e.role)}</T></View><Badge label={label} color={color} /></Row><Progress value={load * 8} color={color} /><T v="small">{plural(e.pendingTasks, 'open task')} · {plural(e.pendingMilestones, 'open milestone')}</T></Card>;
      })}
      {tab === 'projects' && d.projects.filter((x: any) => match(x.name, x.managerName)).map((x: any) => <ProjectCard key={x.id} p={x} />)}
      {tab === 'presence' && <>
        {!!p.error && <Notice color={c.red} text={p.error} />}
        <T v="small">{online} of {presence.length} online · {presence.filter(u => !u.lastLogin).length} never signed in</T>
        <Group>{presence.filter(u => match(u.name, u.email)).map(u => <PersonItem key={u.id} p={u} online={u.isOnline} sub={u.isOnline ? 'Online now' : u.lastLogin ? `Last signed in ${ago(u.lastLogin)}` : 'Never signed in'} right={<Badge value={u.role} />} onPress={go(`/person/${u.id}`)} />)}</Group>
      </>}
    </Screen>
  );
}

function Leader({ isManager }: { isManager: boolean }) {
  const { access } = useAuth();
  const me = useMe();
  const q = useApi(isManager ? '/api/dashboard/manager' : '/api/dashboard/team-leader');
  const team = useApi('/api/team');
  const [busy, setBusy] = useState('');
  const d = q.data;
  if (!d) return <Screen q={q} />;
  const s = d.stats;
  const members: any[] = (team.data?.users || []).filter((u: any) => u.id !== me.id);
  const decide = async (id: string, status: string) => { setBusy(id); if (await attempt(() => send('PATCH', `/api/expenses/${id}`, { status }))) toast(status === 'APPROVED' ? 'Expense approved' : 'Expense rejected'); await q.reload(); setBusy(''); };
  const missing = d.missingReports.length;
  return (
    <Screen q={{ ...q, reload: refreshAll }}>
      <UpNext summary={follows => <Top follows={follows} value={d.todayOff ? 100 : s.reportsExpected ? (s.reportsSubmitted / s.reportsExpected) * 100 : 100} ring={d.todayOff ? 'Off' : `${s.reportsSubmitted}/${s.reportsExpected}`} of={d.todayOff ? undefined : s.reportsExpected} title={d.todayOff ? 'No reports due today' : missing ? `${missing} still to report` : 'Your team has reported'}
        text={d.todayOff || (missing ? 'Your team has until 11:59\u00a0PM IST.' : 'All of today\'s reports are in.')} action="Write my daily report" onPress={go('/report-submit')} />} />
      <Tiles items={[
        { label: 'Overdue tasks', value: s.overdueTasks, icon: 'alert-circle', color: s.overdueTasks ? c.red : c.green, note: `${s.openTasks} open in your team`, onPress: go('/tasks?filter=overdue') },
        { label: 'Due this week', value: s.dueThisWeek, icon: 'calendar', color: c.blue, note: `${s.completedThisWeek} completed`, onPress: go('/tasks') },
        { label: 'Milestones at risk', value: s.atRiskMilestones, icon: 'flag', color: s.atRiskMilestones ? c.amber : c.green, note: 'Delayed, flagged or late', onPress: go('/milestones') },
        { label: 'Open issues', value: s.openIssues, icon: 'warning', color: s.criticalIssues ? c.red : c.violet, note: `${s.criticalIssues} serious`, onPress: go('/issues') },
      ]} />
      <AiSummary />
      {d.pendingApprovals.length > 0 && <><Title text="Expenses to approve" /><Group>{d.pendingApprovals.map((e: any) => <Item key={e.id} title={e.title} sub={e.submittedBy} right={<T style={{ fontWeight: '600' }}>{e.amount}</T>} below={access.approveExpenses ? <Row><Button small icon="checkmark" title="Approve" busy={busy === e.id} onPress={() => decide(e.id, 'APPROVED')} /><Button small kind="danger" title="Reject" disabled={busy === e.id} onPress={() => decide(e.id, 'REJECTED')} /></Row> : <T v="small">Waiting for a manager to approve.</T>} />)}</Group></>}
      <Title text="Needs attention" sub="Overdue tasks, oldest first" action="All overdue" onPress={go('/tasks?filter=overdue')} />
      {d.overdueTasks.length ? <Group>{d.overdueTasks.slice(0, 6).map((t: any) => <Item key={t.id} title={t.title} sub={`${t.assignee || 'Unassigned'}${t.project ? ` · ${t.project}` : ''}`} left={<Avatar name={t.assignee} image={t.assigneeImage} size={36} />} right={<T v="small" color={c.red} style={{ fontWeight: '600' }}>{due(t.deadline).text}</T>} onPress={go(`/task/${t.id}`)} />)}</Group> : <Empty icon="checkmark-done" text="Every task on your team is on schedule." />}
      {missing > 0 && !d.todayOff && <Panel title="Not reported yet" sub={`${missing} of ${s.reportsExpected} people`} action="Team reports" onAction={go('/reports')}><Wrap>{d.missingReports.slice(0, 12).map((m: any) => <View key={m.id} accessible accessibilityLabel={m.name} style={{ alignItems: 'center', width: 62, gap: 4 }}><Avatar name={m.name} image={m.image} size={42} /><T v="small" numberOfLines={1}>{m.name.split(' ')[0]}</T></View>)}</Wrap></Panel>}
      <Title text="Upcoming milestones" action="All" onPress={go('/milestones')} />
      {d.upcomingMilestones.length ? <Group>{d.upcomingMilestones.slice(0, 6).map((m: any) => <Item key={m.id} title={m.title} alert={due(m.targetDate).late ? due(m.targetDate).text : null} sub={[due(m.targetDate).late ? null : due(m.targetDate).text, m.ownerName, m.university].filter(Boolean).join(' · ')} right={<T v="sub" color={c.text} style={{ fontWeight: '600' }}>{m.progress}%</T>} below={<Progress value={m.progress} color={m.atRisk ? c.red : undefined} />} onPress={go('/milestones')} />)}</Group> : <Empty icon="flag-outline" text="Nothing due in the next two weeks." />}
      <Title text={isManager ? 'Your projects' : 'Team projects'} sub={`${s.activeProjects} active, furthest behind first`} action="All" onPress={go('/projects')} />
      {d.projects.length ? d.projects.slice(0, 5).map((p: any) => <ProjectCard key={p.id} p={p} />) : <Empty icon="briefcase-outline" text="No active projects." />}
      <Title text="Your team" sub={`${plural(members.length, 'person', 'people')} reporting to you`} action="Manage" onPress={go('/team')} />
      {!!team.error && <Notice color={c.red} text={team.error} />}
      <Group>{members.map(m => <PersonItem key={m.id} p={m} sub={`${humanize(m.role)} · ${plural(m.activeTasks, 'task')}`} onPress={go(`/person/${m.id}`)} right={<View style={{ alignItems: 'flex-end' }}><T style={{ fontWeight: '600' }}>{m.performanceScore || '–'}</T><T v="small" color={m.performanceTrend === 'UP' ? c.green : m.performanceTrend === 'DOWN' ? c.red : undefined}>{m.performanceTrend === 'UP' ? '↑ Improving' : m.performanceTrend === 'DOWN' ? '↓ Declining' : 'Steady'}</T></View>} />)}</Group>
      {isManager && <Panel title="Business" sub="Partnerships across your team"><Row style={{ justifyContent: 'space-between' }}><T v="sub">Revenue from paid orders</T><T style={{ fontWeight: '600' }}>{money(s.revenue)}</T></Row><Row style={{ justifyContent: 'space-between' }}><T v="sub">Active MOUs</T><T style={{ fontWeight: '600' }}>{s.activeMOUs}</T></Row></Panel>}
    </Screen>
  );
}

function Employee() {
  const me = useMe();
  const q = useApi('/api/dashboard/employee');
  const [tab, setTab] = useState('tasks');
  const [finishing, setFinishing] = useState<string | null>(null);
  const [expense, setExpense] = useState(false);
  const d = q.data;
  if (!d) return <Screen q={q} />;
  const k = d.kpi;
  const report = d.hasSubmittedReport
    ? (d.reportSubmissionTime ? `Sent at ${fmtTime(d.reportSubmissionTime)}.` : 'Sent today.')
    : d.todayOff ? `${d.todayOff}.` : reportWindowOpen() ? 'Send it by 11:59\u00a0PM IST.' : 'You can send it until 11:59\u00a0PM IST.';
  const headline = d.hasSubmittedReport ? 'Your report is in' : d.todayOff ? 'No report due today' : reportWindowOpen() ? 'Your report is due' : 'Report opens at 5\u00a0PM';
  return (
    <Screen q={{ ...q, reload: refreshAll }}>
      <UpNext summary={follows => <Top follows={follows} value={k.efficiencyScore} ring={`${k.efficiencyScore}%`} title={headline} text={`${report} Beads show tasks done in the last 30 days.`} action={d.hasSubmittedReport ? 'Update report' : 'Write daily report'} onPress={go('/report-submit')} />} />
      <Tiles items={[
        { label: 'Report streak', value: k.streak, icon: 'flame', note: k.streak === 1 ? 'day in a row' : 'days in a row', onPress: go('/reports') },
        { label: 'Overdue', value: k.overdueMissions, icon: 'alert-circle', color: k.overdueMissions ? c.red : c.green, note: k.overdueMissions ? 'Tasks and milestones' : 'Fully up to date', onPress: go('/tasks?filter=overdue') },
        { label: 'Milestones', value: k.activeMilestones, icon: 'flag', color: c.violet, note: `${k.completedMilestones} completed`, onPress: () => setTab('milestones') },
        { label: 'Expenses', value: d.pendingExpenses.length, icon: 'wallet', color: c.cyan, note: 'Awaiting approval', onPress: go('/expenses') },
      ]} />
      <Chips value={tab} onChange={setTab} options={[{ value: 'tasks', label: `My tasks ${d.recentTasks.length}` }, { value: 'milestones', label: `My milestones ${d.milestones.length}` }]} />
      {tab === 'tasks' ? (d.recentTasks.length ? <Group>{d.recentTasks.map((t: any) => <TaskItem key={t.id} t={t} who={false} mine onChange={q.reload} onDone={() => setFinishing(t.id)} />)}</Group> : <Empty icon="checkmark-done" text="You're all caught up. New tasks appear here." />)
        : d.milestones.length ? <Group>{d.milestones.map((m: any) => <MilestoneItem key={m.id} m={{ ...m, ownerName: me.name, ownerImage: me.image }} onPress={go('/milestones')} />)}</Group> : <Empty icon="flag-outline" text="Milestones you own appear here." />}
      <Title text="Expense requests" action="New" onPress={() => setExpense(true)} />
      {d.pendingExpenses.length ? <Group>{d.pendingExpenses.map((e: any) => <Item key={e.id} title={e.description || humanize(e.category)} sub={e.project?.name} right={<T style={{ fontWeight: '600' }}>{money(e.amount)}</T>} onPress={go('/expenses')} />)}</Group> : <T v="sub">Nothing waiting for approval.</T>}
      {finishing && <CompleteForm path={`/api/tasks/${finishing}`} status={{ status: 'DONE' }} onClose={() => setFinishing(null)} onDone={() => { toast('Task done'); q.reload(); }} />}
      {expense && <ExpenseForm onClose={() => setExpense(false)} onDone={() => { toast('Expense sent for approval'); q.reload(); }} />}
    </Screen>
  );
}

const Title = ({ text, sub, action, onPress }: { text: string; sub?: string; action?: string; onPress?: () => void }) => (
  <Row style={{ marginTop: 26, alignItems: 'flex-end' }}><View style={{ flex: 1 }}><T v="title" accessibilityRole="header">{text}</T>{!!sub && <T v="small">{sub}</T>}</View>{action && <T v="sub" color={c.accent} accessibilityRole="button" onPress={onPress} style={{ fontWeight: '600', paddingVertical: 4 }}>{action}</T>}</Row>
);
