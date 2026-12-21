// Progreso: tus rachas, tu semana y tus actividades.
import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { GroupPicker } from '@/components/group-picker';
import { Icon } from '@/components/icon';
import { blob, colors, glass, glassLime, glassStrong, shadow } from '@/components/theme';
import { Avatar, Card, Chip, Label, Loading, RoundButton, Row, Screen, T, Wrap } from '@/components/ui';
import { activeGoal } from '@/lib/db';
import { addDays, fmtMinutes, todayAR, weekStart } from '@/lib/dates';
import { useFreshGroup } from '@/lib/current-group';
import { dayStreak, screenWeek, topActivities, weekStreak } from '@/lib/progress';
import { useSession, useUserId } from '@/lib/session';

export default function ProgressTab() {
  const uid = useUserId();
  const { profile } = useSession();
  const { groups, group, data, mine, reload, error } = useFreshGroup();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, 480);
  if (!groups && !error) return <Loading />;

  const days = mine.map((w) => w.done_on);
  const { current, record } = dayStreak(days);
  const activities = topActivities(mine);
  const names = activities.slice(0, 2).map(([a]) => a).join(' y ');
  const isTraining = group?.kind !== 'pantalla';
  const inGroup = data?.workouts.filter((w) => w.user_id === uid) ?? [];
  const goal = data ? activeGoal(data.goals, uid) : undefined;
  const screen = data && !isTraining ? screenWeek(data.members, data.goals, data.screen, uid)[0] : null;
  const loaded = new Set(isTraining ? inGroup.map((w) => w.done_on) : data?.screen.filter((r) => r.user_id === uid).map((r) => r.day));
  const done = inGroup.filter((w) => w.done_on >= weekStart()).length;
  const weekText = isTraining
    ? goal ? `${done} de ${goal.target} entrenos` : `${done} entreno${done === 1 ? '' : 's'}, sin meta todavía`
    : `${screen?.value == null ? 'Sin datos' : fmtMinutes(screen.value)}${goal ? ` · ${goal.direction === 'como_maximo' ? 'máx.' : 'mín.'} ${fmtMinutes(goal.target)}` : ''}`;

  // Panel con la esquina recortada, del ancho de la pantalla. Todo lo de arriba mide 330 de alto.
  const h = insets.top + 286, cut = width * 0.55, step = h - 104, r = 40;
  const panel = `M0 0H${width}V${step - r}a${r} ${r} 0 0 1 ${-r} ${r}H${cut + r}a${r} ${r} 0 0 0 ${-r} ${r}V${h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${r}a${r} ${r} 0 0 1 ${-r} ${-r}Z`;

  return (
    <Screen tabs onRefresh={reload} contentStyle={{ paddingTop: 0 }}>
      <View style={{ height: h + 4 }}>
        <Svg width={width} height={h + 2} style={{ position: 'absolute', left: -20, top: 0 }}>
          <Path d={panel} fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.26)" />
        </Svg>
        <Row style={{ marginTop: insets.top + 16 }}>
          <T w="display" size={34} style={{ flex: 1 }} accessibilityRole="header">Progreso</T>
          <RoundButton icon="settings" label="Ajustes" onPress={() => router.push('/ajustes')} />
        </Row>
        <Row style={{ marginTop: 14, gap: 14 }}>
          <Avatar person={{ id: uid, name: profile?.name ?? '?', avatar: profile?.avatar_path }} size={84} ring shape={0} />
          <View style={{ flex: 1, gap: 4 }}>
            <T w="display" size={26} numberOfLines={1}>{profile?.name}</T>
            <T w="medium" size={14} color={colors.soft} numberOfLines={1}>{names || 'Tu primer entreno te espera'}</T>
          </View>
        </Row>
        <Row style={{ position: 'absolute', left: 2, bottom: 38, gap: 10, width: cut - 30 }}>
          <T w="display" size={52} color={colors.lime}>{current}</T>
          <T w="bold">{current === 1 ? 'día de' : 'días de'}{'\n'}racha</T>
        </Row>
        <View style={[s.weeks, glassStrong, shadow, { width: width * 0.45 - 34 }]}>
          <View style={[s.weeksIcon, glass]}><Icon name="flame" size={16} color={colors.lime} /></View>
          <T w="display" size={26}>{data && isTraining ? weekStreak(data.goals, uid, inGroup.map((w) => w.done_on)) : '–'}</T>
          <T size={12} color={colors.soft}>semanas cumplidas</T>
        </View>
      </View>

      <Row>
        <Stat value={record} text="días, tu récord" /><Stat value={mine.length} text="entrenos en total" />
      </Row>
      <GroupPicker />
      {error && <Card><T>No pudimos cargar tu progreso: {error}</T></Card>}
      {group && data && (
        <Card strong style={{ padding: 16 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ gap: 2, flex: 1 }}><Label>Meta semanal</Label><T w="bold" size={17}>{weekText}</T></View>
            <Chip small text={goal ? 'Cambiar' : 'Proponer'} onPress={() => router.push(`/grupo/${group.id}/meta`)} />
          </Row>
          <Row style={{ justifyContent: 'space-between', gap: 0 }}>
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => {
              const day = addDays(weekStart(), i);
              const on = loaded.has(day), today = day === todayAR();
              return (
                <View key={day} accessibilityLabel={`${day}: ${on ? 'cargado' : 'sin cargar'}`}
                  style={[s.day, on ? [blob(i + 1), { backgroundColor: colors.lime }] : today ? [blob(i + 1), glassLime] : [glass, { borderRadius: 17 }]]}>
                  <T w="bold" size={12} color={on ? colors.bg : today ? colors.lime : colors.muted}>{d}</T>
                </View>
              );
            })}
          </Row>
        </Card>
      )}
      {activities.length > 0 && <Label style={{ marginTop: 6 }}>Mis actividades</Label>}
      <Wrap>{activities.slice(0, 8).map(([a, n]) => <Chip key={a} text={a}><T w="bold" size={14} color={colors.lime}>{n}</T></Chip>)}</Wrap>
      {profile?.bio ? <Card><Label>A largo plazo</Label><T>{profile.bio}</T></Card> : null}
    </Screen>
  );
}

function Stat({ value, text }: { value: number; text: string }) {
  return (
    <Card style={{ flex: 1, height: 84, borderRadius: 24, paddingVertical: 14, paddingHorizontal: 16, gap: 0, justifyContent: 'flex-end' }}>
      <T w="display" size={26}>{value}</T><T size={12} color={colors.soft}>{text}</T>
    </Card>
  );
}

const s = StyleSheet.create({
  weeks: { position: 'absolute', right: 0, bottom: 0, height: 92, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 12, justifyContent: 'flex-end' },
  weeksIcon: { position: 'absolute', right: 10, top: 10, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  day: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
});
