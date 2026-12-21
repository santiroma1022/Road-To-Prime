// Pastillas para cambiar de grupo. Si estás en uno solo no hace falta mostrarlas.
import { ScrollView } from 'react-native';

import { useCurrentGroup } from '@/lib/current-group';
import { Chip } from './ui';

export function GroupPicker() {
  const { groups, group, select } = useCurrentGroup();
  if (!groups || groups.length < 2) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
      {groups.map((g) => <Chip key={g.id} text={g.name} on={g.id === group?.id} onPress={() => select(g.id)} />)}
    </ScrollView>
  );
}
