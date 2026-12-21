// Inicio: tu última foto, tu racha y cómo venís con la meta en el grupo elegido.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GroupPicker } from '@/components/group-picker';
import { Icon, Logo, type IconName } from '@/components/icon';
import { StartGroup } from '@/components/start-group';
import { blob, colors, glass, glassStrong, shadow } from '@/components/theme';
import { Blur, Button, Card, Label, RoundButton, Row, Screen, showError, T, tap } from '@/components/ui';
import { activeGoal, joinGroup } from '@/lib/db';
import { fmtMinutes, weekLabel, weekStart } from '@/lib/dates';
import { useFreshGroup } from '@/lib/current-group';
import { takePendingInvite } from '@/lib/pending-invite';
import { useSignedUrl } from '@/lib/photos';
import { dayStreak, screenWeek } from '@/lib/progress';
import { useSession, useUserId } from '@/lib/session';

export default function Home() {
  const uid = useUserId();
  const { profile } = useSession();
  const { groups, group, data, mine, error, select, reload } = useFreshGroup();
  const [joining, setJoining] = useState(false);

  // ¿Venía de un link de invitación antes de iniciar sesión? Lo usamos ahora.
  useFocusEffect(useCallback(() => {
    (async () => {
      const pending = await takePendingInvite();
      if (!pending) return;
      setJoining(true);
      try { select(await joinGroup(pending)); } catch (e) { showError(e); } finally { setJoining(false); }
    })();
  }, [select]));

  const lastPhoto = useSignedUrl(mine[0]?.media[0]);
  // La foto ocupa el alto que sobra, así el botón de check-in entra en pantalla sin desplazarse.
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const w = Math.min(width, 480) - 40;
  const h = Math.max(230, Math.min(w * 1.12, height - insets.top - insets.bottom - ((groups?.length ?? 0) > 1 ? 488 : 434)));

  if (groups?.length === 0 && !joining) {
    return <Screen title={`Hola, ${profile?.name}`} tabs onRefresh={reload}><StartGroup /></Screen>;
  }

  const isTraining = group?.kind !== 'pantalla';
  const streak = dayStreak(mine.map((x) => x.done_on)).current;
  const goal = data ? activeGoal(data.goals, uid) : undefined;
  const count = data ? data.workouts.filter((x) => x.user_id === uid && x.done_on >= weekStart()).length : 0;
  const me = data && !isTraining ? screenWeek(data.members, data.goals, data.screen, uid)[0] : null;

  return (
    <Screen tabs onRefresh={reload}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row style={{ gap: 10 }}><Logo /><T w="bold">Road to Prime</T></Row>
        <RoundButton icon="bell" label="Avisos" onPress={() => router.push('/avisos')} />
      </Row>
      <GroupPicker />
      {error && <Card><T>No pudimos cargar tus datos: {error}</T><Button title="Reintentar" variant="secondary" onPress={reload} /></Card>}

      <View style={{ height: h, marginTop: 4 }}>
        <View style={[blob(0), { position: 'absolute', left: w * 0.14, top: 14, width: w * 0.86, height: h * 0.95, backgroundColor: colors.lime, opacity: 0.9, transform: [{ rotate: '9deg' }] }]} />
        <View style={[blob(0), s.photo, { width: w * 0.86, height: h * 0.98 }]}>
          {lastPhoto ? <Image source={{ uri: lastPhoto }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} accessibilityLabel="Tu último entreno" />
            : <Icon name="dumbbell" size={72} color={colors.sky} stroke={1.6} />}
          <LinearGradient colors={['rgba(10,23,48,0)', 'rgba(10,23,48,0.75)']} style={s.shade} />
        </View>
        <View style={{ position: 'absolute', left: 2, right: 0, bottom: h * 0.09 }}>
          <Label>Semana del {weekLabel()}</Label>
          <T w="display" size={40} numberOfLines={1} style={s.hello}>Hola, {profile?.name.split(' ')[0]}</T>
        </View>
      </View>

      <Row style={{ gap: 0, marginTop: -18, alignItems: 'flex-start' }}>
        {isTraining
          ? <Tile icon="flame" value={String(streak)} text={streak === 1 ? 'día de racha' : 'días de racha'} lime
              style={{ transform: [{ rotate: '-7deg' }] }} onPress={() => router.navigate('/progreso')} />
          : <Tile icon="phone" value={me?.value == null ? '–' : fmtMinutes(me.value)} text="promedio por día" lime
              style={{ transform: [{ rotate: '-7deg' }] }} onPress={() => router.navigate('/progreso')} />}
        <Tile icon="calendar" style={{ marginLeft: -8, marginTop: 24, transform: [{ rotate: '5deg' }] }}
          onPress={() => group && router.push(`/grupo/${group.id}/meta`)}
          value={isTraining
            ? <>{count}{goal && <T w="display" size={32} color="rgba(255,255,255,0.6)">/{goal.target}</T>}</>
            : goal ? fmtMinutes(goal.target) : '–'}
          text={!goal ? 'Proponete una meta' : isTraining ? 'entrenos de tu meta' : goal.direction === 'como_maximo' ? 'tu máximo por día' : 'tu mínimo por día'} />
      </Row>

      <Button title={isTraining ? 'Hacer check-in' : 'Subir captura'} style={{ marginTop: 14 }}
        onPress={() => router.push(isTraining ? '/nuevo-entreno' : '/nueva-pantalla')} disabled={!group} />
    </Screen>
  );
}

function Tile({ icon, value, text, lime, style, onPress }: {
  icon: IconName; value: ReactNode; text: string; lime?: boolean; style?: ViewStyle; onPress: () => void;
}) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" style={[s.tile, glassStrong, shadow, style]}>
      <Blur radius={30} />
      <View style={[s.tileIcon, glass]}><Icon name={icon} size={18} color={lime ? colors.lime : colors.ink} /></View>
      <T w="display" size={lime && typeof value === 'string' && value.length < 4 ? 44 : typeof value === 'string' && value.length > 6 ? 25 : 32} color={lime ? colors.lime : colors.ink}
        numberOfLines={1} adjustsFontSizeToFit>{value}</T>
      <T w="semi" size={14}>{text}</T>
    </Pressable>
  );
}

const s = StyleSheet.create({
  photo: { position: 'absolute', left: 0, top: 0, backgroundColor: colors.photo, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-3deg' }] },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' },
  hello: { textShadowColor: 'rgba(10,23,48,0.6)', textShadowRadius: 14, textShadowOffset: { width: 0, height: 1 } },
  tile: { flex: 1, height: 146, borderRadius: 30, overflow: 'hidden', paddingHorizontal: 18, paddingVertical: 16, justifyContent: 'flex-end', gap: 2 },
  tileIcon: { position: 'absolute', right: 14, top: 14, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
