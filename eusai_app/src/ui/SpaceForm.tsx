import { useState } from 'react';
import { Pressable } from 'react-native';
import { send } from '@/lib/api';
import { Input, MultiSelect, Row } from './index';
import { FormSheet, useOptions } from './forms';

const COLORS = ['#0052CC', '#00875A', '#6554C0', '#DE350B', '#FF991F', '#00A3BF', '#ad1a72'];
export function SpaceForm({ space, onClose, onDone }: { space?: any; onClose: () => void; onDone: () => void }) {
  const people = useOptions('/api/users');
  const [f, set] = useState({ name: space?.name || '', description: space?.description || '', color: space?.color || COLORS[0], memberIds: (space?.members || []).map((m: any) => m.id) as string[] });
  return (
    <FormSheet title={space ? 'Edit department' : 'New department'} submit={space ? 'Save' : 'Create department'} disabled={!f.name.trim()} onClose={onClose} onSubmit={async () => {
      const { memberIds, ...base } = f;
      const saved = space || (await send('POST', '/api/spaces', { ...base, type: 'DEPARTMENT' }));
      if (space || memberIds.length) await send('PUT', `/api/spaces/${saved.id}`, f);
      onDone();
    }}>
      <Input label="Name" value={f.name} onChangeText={name => set({ ...f, name })} />
      <Input label="Description" multiline value={f.description} onChangeText={description => set({ ...f, description })} />
      <Row>{COLORS.map(x => <Pressable key={x} accessibilityRole="button" accessibilityLabel={`Colour ${x}`} accessibilityState={{ selected: f.color === x }} onPress={() => set({ ...f, color: x })} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: x, borderWidth: f.color === x ? 3 : 0, borderColor: '#fff' }} />)}</Row>
      <MultiSelect label="Members" values={f.memberIds} options={people} onChange={memberIds => set({ ...f, memberIds })} />
    </FormSheet>
  );
}
