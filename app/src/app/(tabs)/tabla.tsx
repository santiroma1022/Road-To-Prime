// Tabla: cómo viene el grupo esta semana. Acompaña, no es un ranking.
import { router } from 'expo-router';
import { View } from 'react-native';

import { GroupPicker } from '@/components/group-picker';
import { Icon } from '@/components/icon';
import { NudgeButton } from '@/components/nudge-button';
import { colors, glassLime } from '@/components/theme';
import { Avatar, Button, Card, EmptyState, Label, ListItem, Loading, Progress, Row, Screen, T } from '@/components/ui';
import { fmtMinutes, weekLabel } from '@/lib/dates';
import { useFreshGroup, type GroupData } from '@/lib/current-group';
import { screenWeek, trainingWeek, type Standing } from '@/lib/progress';
import { useUserId } from '@/lib/session';

export default function Board() {
  const uid = useUserId();
  const { groups, group, data, reload, error } = useFreshGroup();
  if (groups?.length === 0) {
    return (
      <Screen title="Tabla" tabs>
        <EmptyState icon="chart" title="Primero, un grupo" text="Acá vas a ver cómo viene cada uno con su meta.">
          <Button title="Crear o unirme" variant="lime" onPress={() => router.push('/unirse')} />
        </EmptyState>
      </Screen>
    );
  }
  if (!group && error) return <Screen title="Tabla" tabs onRefresh={reload}><Card><T>No pudimos cargar tus grupos: {error}</T></Card></Screen>;
  if (!group || (!data && !error)) return <Loading />;
  const week = <View style={{ borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.12)' }}><T w="semi" size={13}>{weekLabel()}</T></View>;
  return (
    <Screen title={group.kind === 'pantalla' ? group.name : 'Tabla'} right={group.kind === 'entrenamiento' && week} tabs onRefresh={reload}>
      <GroupPicker />
      {error && <Card><T>No pudimos cargar el grupo: {error}</T></Card>}
      {data && (group.kind === 'entrenamiento' ? <Training data={data} uid={uid} /> : <LessScreen data={data} uid={uid} />)}
      <Card style={{ paddingVertical: 0, gap: 0 }}>
        {group.kind === 'entrenamiento' && <ListItem first title="Resumen de la semana pasada" value="Votá" onPress={() => router.push(`/grupo/${group.id}/resumen`)} />}
        <ListItem first={group.kind !== 'entrenamiento'} title="Metas del grupo" onPress={() => router.push(`/grupo/${group.id}/meta`)} />
        <ListItem title="Invitar amigos" value={`${group.members.length} en el grupo`} onPress={() => router.push(`/grupo/${group.id}`)} />
      </Card>
    </Screen>
  );
}

function Training({ data, uid }: { data: GroupData; uid: string }) {
  const rows = trainingWeek(data.members, data.goals, data.workouts, uid);
  const team = rows.reduce((a, r) => a + (r.goal?.direction === 'al_menos' ? r.goal.target : 0), 0);
  const done = rows.reduce((a, r) => a + (r.value ?? 0), 0);
  const left = (r: Standing) => (r.goal?.direction === 'al_menos' ? r.goal.target - (r.value ?? 0) : 0);
  const stats: [string | number, string][] = [
    [rows.filter((r) => r.met).length, 'cumplieron'],
    [rows.filter((r) => left(r) === 1).length, 'les falta poco'],
    [rows.reduce((a, r) => a + r.minutes, 0), 'minutos'],
  ];
  const detail = (r: Standing) => {
    const n = r.value ?? 0;
    const mins = r.minutes ? ` · ${r.minutes} min` : '';
    if (!r.goal) return `${n} entreno${n === 1 ? '' : 's'} · todavía sin meta`;
    if (r.goal.direction === 'como_maximo') return `${n} de ${r.goal.target} como máximo${mins}`;
    return left(r) > 0 ? `${n} de ${r.goal.target} · ${left(r) === 1 ? 'falta 1' : `faltan ${left(r)}`}` : `${n} de ${r.goal.target}${mins}`;
  };
  return (
    <>
      <Card strong style={{ borderRadius: 32, paddingHorizontal: 22, paddingVertical: 20 }}>
        <Label>Meta del equipo</Label>
        <Row style={{ gap: 10, alignItems: 'flex-end' }}>
          <T w="display" size={48} color={colors.lime}>{done}{team > 0 && <T w="display" size={48}>/{team}</T>}</T>
          <T color={colors.soft} style={{ marginBottom: 4 }}>{done === 1 && !team ? 'entreno' : 'entrenos'}{'\n'}entre todos</T>
        </Row>
        <Progress value={team ? done / team : 0} />
        <Row style={{ gap: 8 }}>
          {stats.map(([n, t]) => (
            <View key={t} style={{ flex: 1 }}><T w="display" size={22}>{n}</T><T size={12} color={colors.muted}>{t}</T></View>
          ))}
        </Row>
      </Card>
      <View style={{ gap: 10 }}>
        {rows.map((r) => (
          <Card key={r.id} style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 24, minHeight: 72, paddingVertical: 10, paddingHorizontal: 14 }}>
            <Avatar person={r} />
            <View style={{ flex: 1, gap: 2 }}>
              <T w="bold" numberOfLines={1}>{r.name}{r.id === uid ? ' (vos)' : ''}</T>
              <T size={13} color={colors.muted}>{detail(r)}</T>
            </View>
            {r.met ? <Done /> : r.id !== uid && <NudgeButton key={data.groupId} groupId={data.groupId} to={r.id} kind="aliento" text="Dar aliento" />}
          </Card>
        ))}
      </View>
    </>
  );
}

function Done() {
  return (
    <Row style={[glassLime, { gap: 6, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 }]}>
      <Icon name="check" size={14} color={colors.lime} stroke={3} /><T w="bold" size={13} color={colors.lime}>Cumplió</T>
    </Row>
  );
}

function LessScreen({ data, uid }: { data: GroupData; uid: string }) {
  const rows = screenWeek(data.members, data.goals, data.screen, uid);
  const me = rows[0]; // siempre venís primero
  const others = rows.slice(1);
  const max = Math.max(...rows.map((r) => r.value ?? 0), 480); // 8 h: así las barras se comparan entre sí
  const diff = me.goal && me.value != null ? me.goal.target - me.value : null;
  return (
    <>
      <T size={16} color={colors.soft} style={{ marginTop: -6 }}>Menos pantalla · semana del {weekLabel()}</T>
      <Card strong style={{ borderRadius: 30, transform: [{ rotate: '-1.5deg' }] }}>
        <Label>{me.goal ? `Tu meta · ${me.goal.direction === 'como_maximo' ? 'máx.' : 'mín.'} ${fmtMinutes(me.goal.target)} por día` : 'Todavía no tenés meta'}</Label>
        <Row style={{ gap: 8, alignItems: 'flex-end' }}>
          <T w="display" size={36} color={colors.lime}>{me.value == null ? '–' : fmtMinutes(me.value)}</T>
          <T size={14} color={colors.soft} style={{ marginBottom: 4 }}>promedio</T>
        </Row>
        <Progress value={me.goal && me.value != null ? me.value / me.goal.target : 0} color={me.met || !me.goal ? colors.lime : colors.sky} />
        <T size={13} color={colors.muted}>
          {diff == null ? 'Subí la captura de un día para empezar a ver tu promedio.'
            : diff === 0 ? 'Estás justo en tu meta.'
            : `${me.met ? 'Vas bien' : 'Todavía hay tiempo'}: ${fmtMinutes(Math.abs(diff))} ${diff > 0 ? 'por debajo' : 'por arriba'} de tu meta.`}
        </T>
      </Card>
      {others.length > 0 && <Label style={{ marginTop: 6 }}>Cómo vienen tus amigos</Label>}
      {others.length > 0 && (
        <Card style={{ paddingVertical: 4, paddingHorizontal: 14, gap: 0 }}>
          {others.map((r, i) => (
            <Row key={r.id} style={{ minHeight: 68, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
              <Avatar person={r} size={40} />
              <View style={{ flex: 1, gap: 6 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T w="bold" size={14} numberOfLines={1} style={{ flexShrink: 1 }}>{r.name}</T>
                  <T size={13} color={colors.muted}>{r.value == null ? 'sin datos' : `${fmtMinutes(r.value)} por día`}</T>
                </Row>
                <Progress height={6} value={(r.value ?? 0) / max} color={r.met ? colors.lime : colors.sky} />
              </View>
              {!r.met && <NudgeButton key={data.groupId} groupId={data.groupId} to={r.id} kind="recordatorio" text="Avisarle" />}
            </Row>
          ))}
        </Card>
      )}
      <Button title="Subir captura" onPress={() => router.push('/nueva-pantalla')} />
    </>
  );
}
