// Festejo: aparece justo cuando un check-in completa la meta de la semana.
import { router, useLocalSearchParams } from 'expo-router';
import { View, type ViewStyle } from 'react-native';

import { Icon } from '@/components/icon';
import { blob, colors } from '@/components/theme';
import { AvatarStack, Button, Card, Screen, T } from '@/components/ui';
import { useFreshGroup } from '@/lib/current-group';
import { trainingWeek, weekStreak } from '@/lib/progress';
import { useUserId } from '@/lib/session';

const CONFETTI: [ViewStyle['left'], number, string, string][] = [
  ['16%', 70, colors.lime, '-20deg'], ['78%', 88, colors.sky, '25deg'], ['8%', 14, colors.sky, '40deg'],
  ['88%', 28, colors.lime, '-35deg'], ['10%', 280, '#fff', '15deg'], ['88%', 270, '#fff', '-15deg'], ['52%', 38, colors.sky, '60deg'],
];

export default function GoalMet() {
  const { n, meta } = useLocalSearchParams<{ n: string; meta: string }>();
  const uid = useUserId();
  const { data } = useFreshGroup();
  const weeks = data ? weekStreak(data.goals, uid, data.workouts.filter((w) => w.user_id === uid).map((w) => w.done_on)) : 0;
  const also = data ? trainingWeek(data.members, data.goals, data.workouts, uid).filter((r) => r.met && r.id !== uid) : [];
  const names = also.map((r) => r.name);
  return (
    <Screen contentStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <View style={{ height: 340, justifyContent: 'flex-end', alignItems: 'center' }}>
        {CONFETTI.map(([left, top, backgroundColor, rotate], i) => (
          <View key={i} style={{ position: 'absolute', left, top, width: 12, height: 26, borderRadius: 4, backgroundColor, transform: [{ rotate }] }} />
        ))}
        <View style={[blob(0), { width: 200, height: 200, marginBottom: 20, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }], boxShadow: '0px 0px 60px rgba(212,242,90,0.35)' }]}>
          <Icon name="check" size={92} color={colors.bg} stroke={3} />
        </View>
      </View>
      <T w="display" size={36} center>¡Cumpliste tu{'\n'}meta semanal!</T>
      <T size={16} color={colors.soft} center>{n} de {meta} entrenos.{weeks > 1 ? ` Ya llevás ${weeks} semanas cumplidas.` : ''}</T>
      {also.length > 0 && (
        <Card style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 24, padding: 14 }}>
          <AvatarStack people={also} max={3} />
          <T size={14} style={{ flex: 1 }}>{names.length === 1 ? `${names[0]} también cumplió` : names.length <= 3 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)} también cumplieron` : `${names[0]}, ${names[1]} y ${names.length - 2} más también cumplieron`}</T>
        </Card>
      )}
      <Button title="Verlo en el muro" onPress={() => router.dismissTo('/muro')} style={{ marginTop: 8 }} />
      <Button title="Seguir" variant="ghost" onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}
