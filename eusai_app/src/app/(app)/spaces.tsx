import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/useApi';
import { Chevron, Empty, Fab, Group, ModuleIcon, Item, Row, Screen, T } from '@/ui';
import { SpaceForm } from '@/ui/SpaceForm';

export default function Spaces() {
  const { access } = useAuth();
  const q = useApi<any[]>('/api/spaces');
  const [creating, setCreating] = useState(false);
  return (
    <View style={{ flex: 1 }}>
      <Screen q={q}>
        {!!q.data?.length && <Group>{q.data.map(s => <Item key={s.id} title={s.name} sub={s.description} left={<ModuleIcon icon="business" color={s.color} />} right={<Row><T v="small">{s._count.projects} projects</T><Chevron /></Row>} onPress={() => router.push(`/space/${s.id}`)} />)}</Group>}
        {!q.data?.length && <Empty text="You aren't in any departments yet." />}
      </Screen>
      {access.createDepartment && <Fab label="New department" onPress={() => setCreating(true)} />}
      {creating && <SpaceForm onClose={() => setCreating(false)} onDone={q.reload} />}
    </View>
  );
}
