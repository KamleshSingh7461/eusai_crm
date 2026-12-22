import React, { useState } from 'react';
import { useMe, useAuth } from '@/lib/auth';
import { send } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { dayFromNow, dayKey, humanize, opts } from '@/lib/format';
import { pickAndUpload, type Uploaded } from '@/lib/pick';
import { attempt, Button, c, DateField, Input, MultiSelect, Select, Sheet, T, type Option } from './index';

export const PRIORITIES: Option[] = [{ value: '1', label: 'Low' }, { value: '2', label: 'Medium' }, { value: '3', label: 'High' }];
export const PROJECT_STATUS = opts('INITIATION', 'PLANNING', 'EXECUTION', 'MONITORING', 'CLOSED');
export const CATEGORIES: Option[] = [{ value: 'EUSAI_AGREEMENT', label: 'EUSAI Agreement' }, { value: 'SPORTS_LOGO', label: 'Sports Logo Agreement' }, { value: 'MOU', label: 'MOU' }, { value: 'BUSINESS_ORDER', label: 'Business Order' }, { value: 'CUSTOM', label: 'Custom' }];
const same = (list: string[]) => list.map(v => ({ value: v, label: v }));

export function FormSheet({ title, onClose, onSubmit, submit = 'Save', disabled, children }: { title: string; onClose: () => void; onSubmit: () => Promise<unknown>; submit?: string; disabled?: boolean; children: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    setBusy(true); setError('');
    try { await onSubmit(); onClose(); } catch (e: any) { setError(e.message); setBusy(false); }
  };
  return <Sheet open title={title} onClose={onClose} footer={<>{!!error && <T v="sub" color={c.red}>{error}</T>}<Button title={submit} onPress={go} busy={busy} disabled={disabled} /></>}>{children}</Sheet>;
}

/** People this person may give work to: everyone for a Director, otherwise themself and their direct reports. */
export function useAssignees(): Option[] {
  const me = useMe();
  const { data } = useApi<any[]>('/api/users');
  return (data || [])
    .filter(u => me.role === 'DIRECTOR' || u.id === me.id || u.reportingManagers?.some((m: any) => m.id === me.id))
    .map(u => ({ value: u.id, label: u.id === me.id ? `${u.name || u.email} (me)` : u.name || u.email, hint: humanize(u.role) }));
}
export function useOptions(path: string | null, pick: (d: any) => any[] = d => d): Option[] {
  const { data } = useApi(path);
  return data ? pick(data).map((x: any) => ({ value: x.id, label: x.name || x.legalName || x.email })) : [];
}

export function TaskForm({ task, projectId = '', onClose, onDone }: { task?: any; projectId?: string; onClose: () => void; onDone: () => void }) {
  const people = useAssignees();
  const projects = useOptions('/api/projects');
  const [f, set] = useState({ title: task?.title || '', description: task?.description || '', deadline: task ? dayKey(new Date(task.deadline)) : dayFromNow(7), priority: String(task?.priority || 2), projectId, category: 'CUSTOM', assignedToIds: [] as string[] });
  const up = (p: Partial<typeof f>) => set({ ...f, ...p });
  const deadline = () => new Date(`${f.deadline}T23:59:00`).toISOString();
  return (
    <FormSheet title={task ? 'Edit task' : 'New task'} submit={task ? 'Save' : 'Create task'} onClose={onClose} disabled={!f.title.trim()} onSubmit={async () => {
      if (task) await send('PATCH', `/api/tasks/${task.id}`, { title: f.title.trim(), description: f.description, deadline: deadline(), priority: f.priority });
      else await send('POST', '/api/tasks', { ...f, title: f.title.trim(), deadline: deadline() });
      onDone();
    }}>
      <Input label="Title" value={f.title} onChangeText={title => up({ title })} />
      <Input label="Description" multiline value={f.description} onChangeText={description => up({ description })} />
      {!task && <MultiSelect label="Assign to" values={f.assignedToIds} options={people} onChange={assignedToIds => up({ assignedToIds })} placeholder="No one yet" />}
      <DateField label="Deadline" value={f.deadline} onChange={d => up({ deadline: d })} />
      <Select label="Priority" value={f.priority} options={PRIORITIES} onChange={priority => up({ priority })} />
      {!task && <><Select label="Project" value={f.projectId} options={projects} allowNone="No project" onChange={v => up({ projectId: v })} /><Select label="Category" value={f.category} options={CATEGORIES} onChange={category => up({ category })} /></>}
    </FormSheet>
  );
}

export function MilestoneForm({ projectId = '', onClose, onDone }: { projectId?: string; onClose: () => void; onDone: () => void }) {
  const people = useAssignees();
  const projects = useOptions('/api/projects');
  const universities = useOptions('/api/universities', d => d.universities);
  const [f, set] = useState({ title: '', description: '', category: 'MOU', priority: 'MEDIUM', targetDate: dayFromNow(30), ownerIds: [] as string[], projectId, universityId: '', mouType: '', orderType: '' });
  const up = (p: Partial<typeof f>) => set({ ...f, ...p });
  const order = f.category === 'BUSINESS_ORDER';
  return (
    <FormSheet title="New milestone" submit="Create milestone" onClose={onClose} disabled={!f.title.trim() || (order && !f.universityId)} onSubmit={async () => {
      await send('POST', '/api/milestones', {
        ...f, title: f.title.trim(), ownerIds: f.ownerIds.length ? f.ownerIds : undefined, mouType: f.category === 'MOU' ? f.mouType : undefined,
        orderType: order ? f.orderType : undefined, universityName: order ? universities.find(u => u.value === f.universityId)?.label : undefined,
      });
      onDone();
    }}>
      <Input label="Title" value={f.title} onChangeText={title => up({ title })} />
      <Select label="Category" value={f.category} options={CATEGORIES} onChange={category => up({ category })} />
      {f.category === 'MOU' && <Select label="MOU type" value={f.mouType} allowNone="Not set" onChange={mouType => up({ mouType })} options={same(['Merchandise Store MOU', 'School Spirit Agreement/MOU', 'FGSN Studio Agreement/MOU', 'Outgoing Program MOU', 'Alumni Establishment MOU'])} />}
      {order && <Select label="Order type" value={f.orderType} allowNone="Not set" onChange={orderType => up({ orderType })} options={same(['School Spirit', 'Outgoing Packages', 'Merchandise Jersey'])} />}
      <Select label={order ? 'University (required)' : 'University'} value={f.universityId} options={universities} allowNone="None" onChange={universityId => up({ universityId })} />
      <MultiSelect label="Owner" values={f.ownerIds} options={people} onChange={ownerIds => up({ ownerIds })} placeholder="Me" />
      <DateField label="Target date" value={f.targetDate} onChange={targetDate => up({ targetDate })} />
      <Select label="Priority" value={f.priority} options={opts('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')} onChange={priority => up({ priority })} />
      <Select label="Project" value={f.projectId} options={projects} allowNone="No project" onChange={v => up({ projectId: v })} />
      <Input label="Description" multiline value={f.description} onChangeText={description => up({ description })} />
    </FormSheet>
  );
}

export function ProjectForm({ project, spaceId = '', onClose, onDone }: { project?: any; spaceId?: string; onClose: () => void; onDone: () => void }) {
  const managers = useOptions('/api/users/managers');
  const spaces = useOptions('/api/spaces');
  const [f, set] = useState({
    name: project?.name || '', description: project?.description || '', status: project?.status || 'INITIATION', budget: String(Number(project?.budget || 0)),
    startDate: project ? dayKey(new Date(project.startDate)) : dayKey(new Date()), endDate: project ? dayKey(new Date(project.endDate)) : dayFromNow(90),
    managerIds: (project?.managers || []).map((m: any) => m.id) as string[], spaceId,
  });
  const up = (p: Partial<typeof f>) => set({ ...f, ...p });
  return (
    <FormSheet title={project ? 'Edit project' : 'New project'} submit={project ? 'Save' : 'Create project'} onClose={onClose} disabled={!f.name.trim()} onSubmit={async () => {
      if (f.endDate < f.startDate) throw new Error("The end date can't be before the start date.");
      const base = { name: f.name.trim(), description: f.description, startDate: f.startDate, endDate: f.endDate, managerIds: f.managerIds };
      if (project) await send('PATCH', `/api/projects/${project.id}`, { ...base, status: f.status, budget: Number(f.budget) || 0 });
      else await send('POST', '/api/projects', { ...base, spaceId: f.spaceId, managerName: managers.filter(m => f.managerIds.includes(m.value)).map(m => m.label).join(', ') });
      onDone();
    }}>
      <Input label="Name" value={f.name} onChangeText={name => up({ name })} />
      <Input label="Description" multiline value={f.description} onChangeText={description => up({ description })} />
      <DateField label="Starts" value={f.startDate} onChange={startDate => up({ startDate })} />
      <DateField label="Ends" value={f.endDate} onChange={endDate => up({ endDate })} />
      <MultiSelect label="Managers" values={f.managerIds} options={managers} onChange={managerIds => up({ managerIds })} />
      {project
        ? <><Select label="Status" value={f.status} options={PROJECT_STATUS} onChange={status => up({ status })} /><Input label="Budget (₹)" keyboardType="numeric" value={f.budget} onChangeText={budget => up({ budget })} /></>
        : <Select label="Department" value={f.spaceId} options={spaces} allowNone="No department" onChange={v => up({ spaceId: v })} />}
    </FormSheet>
  );
}

export function IssueForm({ issue, projectId = '', onClose, onDone }: { issue?: any; projectId?: string; onClose: () => void; onDone: () => void }) {
  const { access } = useAuth();
  const people = useOptions('/api/users');
  const projects = useOptions('/api/projects');
  const [f, set] = useState({ title: issue?.title || '', description: issue?.description || '', severity: issue?.severity || 'MEDIUM', status: issue?.status || 'OPEN', projectId: issue?.projectId || projectId, assignedToId: issue?.assignedToId || '', resolution: issue?.resolution || '' });
  const up = (p: Partial<typeof f>) => set({ ...f, ...p });
  const closing = ['RESOLVED', 'CLOSED'].includes(f.status);
  // someone's project may not be in this person's list; keep it selectable so saving doesn't lose it
  const projectOptions = issue?.project && !projects.some(p => p.value === issue.projectId) ? [{ value: issue.projectId, label: issue.project.name }, ...projects] : projects;
  return (
    <FormSheet title={issue ? 'Update issue' : 'Report an issue'} submit={issue ? 'Save' : 'Report issue'} onClose={onClose} disabled={!f.title.trim() || (closing && !f.resolution.trim())} onSubmit={async () => {
      const base = { title: f.title.trim(), description: f.description, severity: f.severity, projectId: f.projectId || null };
      if (issue) await send('PUT', '/api/issues', { ...base, id: issue.id, status: f.status, resolution: f.resolution, ...(access.lead ? { assignedToId: f.assignedToId || null } : {}) });
      else await send('POST', '/api/issues', { ...base, assignedToId: f.assignedToId || null });
      onDone();
    }}>
      <Input label="Title" value={f.title} onChangeText={title => up({ title })} />
      <Input label="What's happening?" multiline value={f.description} onChangeText={description => up({ description })} />
      <Select label="Severity" value={f.severity} options={opts('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')} onChange={severity => up({ severity })} />
      <Select label="Project" value={f.projectId} options={projectOptions} allowNone="No project" onChange={v => up({ projectId: v })} />
      {(!issue || access.lead) && <Select label="Assigned to" value={f.assignedToId} options={people} allowNone="No one yet" onChange={assignedToId => up({ assignedToId })} />}
      {issue && <Select label="Status" value={f.status} options={opts('OPEN', 'RESOLVING', 'RESOLVED', 'CLOSED')} onChange={status => up({ status })} />}
      {issue && closing && <Input label="How was it resolved?" multiline value={f.resolution} onChangeText={resolution => up({ resolution })} />}
    </FormSheet>
  );
}

export function ExpenseForm({ projectId = '', onClose, onDone }: { projectId?: string; onClose: () => void; onDone: () => void }) {
  const projects = useOptions('/api/projects');
  const [f, set] = useState({ projectId, amount: '', category: 'TRAVEL', description: '' });
  return (
    <FormSheet title="Log an expense" submit="Submit for approval" onClose={onClose} disabled={!f.projectId || !(Number(f.amount) > 0)} onSubmit={async () => { await send('POST', '/api/expenses', f); onDone(); }}>
      {!projectId && <Select label="Project" value={f.projectId} options={projects} onChange={v => set({ ...f, projectId: v })} />}
      <Input label="Amount (₹)" keyboardType="numeric" value={f.amount} onChangeText={amount => set({ ...f, amount })} />
      <Select label="Category" value={f.category} options={opts('TRAVEL', 'HARDWARE', 'SOFTWARE', 'SERVICES')} onChange={category => set({ ...f, category })} />
      <Input label="What is it for?" multiline value={f.description} onChangeText={description => set({ ...f, description })} />
    </FormSheet>
  );
}

/** Marks a task or milestone finished, with an optional remark and proof file. */
export function CompleteForm({ path, status, onClose, onDone }: { path: string; status: Record<string, unknown>; onClose: () => void; onDone: () => void }) {
  const [remark, setRemark] = useState('');
  const [proof, setProof] = useState<Uploaded | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <FormSheet title="Mark as done" submit="Mark as done" onClose={onClose} disabled={busy} onSubmit={async () => { await send('PATCH', path, { ...status, completionRemark: remark.trim() || undefined, completionProof: proof?.url }); onDone(); }}>
      <Input label="Remark" multiline value={remark} onChangeText={setRemark} placeholder="What was delivered?" />
      <Button kind="plain" icon="attach" busy={busy} title={proof ? proof.name : 'Attach proof'} onPress={async () => { setBusy(true); await attempt(async () => { const f = await pickAndUpload(); if (f) setProof(f); }); setBusy(false); }} />
    </FormSheet>
  );
}
