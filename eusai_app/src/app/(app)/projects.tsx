import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/useApi';
import { Chips, Empty, Fab, Screen, Search, toast } from '@/ui';
import { ProjectForm, PROJECT_STATUS } from '@/ui/forms';
import { ProjectCard } from '@/ui/work';

export default function Projects() {
  const { access } = useAuth();
  const q = useApi<any[]>('/api/projects');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('ALL');
  const [creating, setCreating] = useState(false);
  const list = (q.data || []).filter(p => (status === 'ALL' || p.status === status) && `${p.name} ${p.space?.name || ''}`.toLowerCase().includes(text.toLowerCase()));
  return (
    <View style={{ flex: 1 }}>
      <Screen q={q}>
        <Search value={text} onChange={setText} placeholder="Search projects" />
        <Chips value={status} onChange={setStatus} options={[{ value: 'ALL', label: 'All' }, ...PROJECT_STATUS]} />
        {list.map(p => <ProjectCard key={p.id} p={p} />)}
        {!list.length && <Empty icon="briefcase-outline" text="No projects here." />}
      </Screen>
      {access.createProject && <Fab label="New project" onPress={() => setCreating(true)} />}
      {creating && <ProjectForm onClose={() => setCreating(false)} onDone={() => { toast('Project created'); q.reload(); }} />}
    </View>
  );
}
