// La pantalla central de la app: un grupo. Primero se ve lo que hicieron los demás
// (el centro es el grupo, no tu progreso), después los miembros y la invitación.
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, RefreshControl, Share, StyleSheet, Text, View } from 'react-native';

import { Badge, Body, Button, Card, H2, Muted, Row, Screen, colors, confirmAsk, showError, showInfo } from '@/components/ui';
import {
  KIND_LABEL, activeGoal, goalMet, groupGoals, groupMembers, groupWorkouts, leaveGroup, removeReaction,
  screenTimes, setReaction, signedUrls, getGroup,
  type Goal, type Group, type Member, type ScreenTime, type Workout,
} from '@/lib/db';
import { addDays, fmtMinutes, prettyDay, todayAR, weekStart } from '@/lib/dates';
import { useUserId } from '@/lib/session';

type Data = {
  group: Group; members: Member[]; goals: Goal[];
  workouts: Workout[]; screen: ScreenTime[]; urls: Record<string, string>;
};

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const [data, setData] = useState<Data | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const group = await getGroup(id);
      if (!group) { showError('No encontramos ese grupo (o ya no sos miembro).'); return router.replace('/'); }
      // Pedimos varias cosas a la vez (Promise.all) para que cargue más rápido.
      const [members, goals] = await Promise.all([groupMembers(id), groupGoals(id)]);
      let workouts: Workout[] = [], screen: ScreenTime[] = [], paths: string[] = [];
      if (group.kind === 'entrenamiento') {
        workouts = await groupWorkouts(id);
        paths = workouts.flatMap((w) => w.media);
      } else {
        screen = await screenTimes(members.map((m) => m.user_id), addDays(todayAR(), -13));
        paths = screen.map((r) => r.proof_path);
      }
      setData({ group, members, goals, workouts, screen, urls: await signedUrls(paths) });
    } catch (e) { showError(e); }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!data) return <Screen><Muted>Cargando…</Muted></Screen>;
  const { group, members, goals } = data;
  const nameOf = (u: string) => members.find((m) => m.user_id === u)?.profiles?.name ?? '¿?';
  const isTraining = group.kind === 'entrenamiento';

  const invite = async () => {
    // Link que abre la app directo en "unirse". Mientras probamos con Expo Go, este link
    // empieza con exp://; en la app instalada de verdad empezará con roadtoprime://
    // En la web, el link es la dirección de la página (https://...).
    const link = Linking.createURL(`unirse/${group.invite_code}`);
    const message = `Sumate a "${group.name}" en Road To Prime: ${link}\n(o pegá este código en "Unirme": ${group.invite_code})`;
    if (Platform.OS === 'web' && !navigator.share) {
      // Navegadores de compu sin "compartir": copiamos el mensaje.
      await navigator.clipboard.writeText(message);
      return showInfo('Link copiado', 'Pegalo en WhatsApp o donde quieras.');
    }
    try { await Share.share({ message }); } catch { /* cerraste el menú de compartir */ }
  };
  const leave = async () => {
    if (!(await confirmAsk('¿Salir del grupo?'))) return;
    try { await leaveGroup(id, uid); router.replace('/'); } catch (e) { showError(e); }
  };

  return (
    <Screen refresh={<RefreshControl refreshing={refreshing} onRefresh={async () => {
      setRefreshing(true); await load(); setRefreshing(false);
    }} />}>
      <Stack.Screen options={{ title: group.name }} />
      <Row><Muted>{KIND_LABEL[group.kind]}</Muted><Muted>· {members.length} miembro{members.length === 1 ? '' : 's'}</Muted></Row>

      <Row>
        <View style={{ flex: 1 }}>
          <Button title={isTraining ? '+ Cargar entreno' : '+ Cargar tiempo'}
            onPress={() => router.push(`/grupo/${id}/${isTraining ? 'entreno' : 'pantalla'}`)} />
        </View>
        <Button title="Mi meta" variant="secondary" onPress={() => router.push(`/grupo/${id}/meta`)} />
        <Button title="Invitar" variant="secondary" onPress={invite} />
      </Row>

      {isTraining
        ? <TrainingWeek members={members} goals={goals} workouts={data.workouts} />
        : <ScreenWeek members={members} goals={goals} rows={data.screen} />}

      <H2>{isTraining ? 'Actividad del grupo' : 'Tiempo en pantalla (últimos 14 días)'}</H2>
      {isTraining
        ? (data.workouts.length === 0
            ? <Muted>Nadie cargó entrenos todavía. ¡Arrancá vos!</Muted>
            : data.workouts.map((w) => <WorkoutCard key={w.id} w={w} urls={data.urls} uid={uid} onChange={load} />))
        : (data.screen.length === 0
            ? <Muted>Nadie cargó su tiempo todavía.</Muted>
            : data.screen.map((r) => (
              <Card key={r.user_id + r.day}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Body bold>{nameOf(r.user_id)}</Body><Muted>{prettyDay(r.day)}</Muted>
                </Row>
                <Text style={s.big}>{fmtMinutes(r.minutes)}</Text>
                {data.urls[r.proof_path] && <Image source={{ uri: data.urls[r.proof_path] }} style={s.proof} contentFit="contain" />}
              </Card>
            )))}

      <H2>Miembros</H2>
      <Card>
        {members.map((m) => (
          <View key={m.user_id} style={{ gap: 2 }}>
            <Row><Body bold>{m.profiles?.name ?? '¿?'}</Body>{m.role === 'admin' && <Badge text="admin" />}</Row>
            {m.profiles?.bio ? <Muted small>{m.profiles.bio}</Muted> : null}
          </View>
        ))}
      </Card>
      <Button title="Salir del grupo" variant="danger" onPress={leave} />
    </Screen>
  );
}

// Resumen de la semana en Entrenamiento: cuántos entrenos lleva cada uno vs. su meta.
function TrainingWeek({ members, goals, workouts }: { members: Member[]; goals: Goal[]; workouts: Workout[] }) {
  const monday = weekStart();
  const count: Record<string, number> = {};
  for (const w of workouts) if (w.done_on >= monday) count[w.user_id] = (count[w.user_id] ?? 0) + 1;
  return (
    <Card>
      <H2>Esta semana</H2>
      {members.map((m) => {
        const n = count[m.user_id] ?? 0;
        const goal = activeGoal(goals, m.user_id);
        return (
          <Row key={m.user_id} style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Body bold>{m.profiles?.name ?? '¿?'}</Body>
              <Muted small>{n} entreno{n === 1 ? '' : 's'}{goal ? ` · meta: ${goal.title} (${goal.direction === 'como_maximo' ? 'máx.' : 'mín.'} ${goal.target})` : ' · sin meta'}</Muted>
            </View>
            {goal && <Badge text={goalMet(goal, n) ? '✓ cumplida' : 'en camino'} tone={goalMet(goal, n) ? 'ok' : 'warn'} />}
          </Row>
        );
      })}
    </Card>
  );
}

// Resumen en Menos pantalla.
// SUPUESTO: la meta es un promedio diario en minutos (ej. "como máximo 180 min por día").
function ScreenWeek({ members, goals, rows }: { members: Member[]; goals: Goal[]; rows: ScreenTime[] }) {
  const monday = weekStart();
  const byUser: Record<string, number[]> = {};
  for (const r of rows) if (r.day >= monday) (byUser[r.user_id] ??= []).push(r.minutes);
  return (
    <Card>
      <H2>Esta semana (promedio por día)</H2>
      {members.map((m) => {
        const list = byUser[m.user_id] ?? [];
        const avg = list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null;
        const goal = activeGoal(goals, m.user_id);
        return (
          <Row key={m.user_id} style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Body bold>{m.profiles?.name ?? '¿?'}</Body>
              <Muted small>
                {avg == null ? 'sin datos' : `${fmtMinutes(avg)} (${list.length} día${list.length === 1 ? '' : 's'})`}
                {goal ? ` · meta: ${goal.direction === 'como_maximo' ? 'máx.' : 'mín.'} ${fmtMinutes(goal.target)}` : ' · sin meta'}
              </Muted>
            </View>
            {goal && avg != null && <Badge text={goalMet(goal, avg) ? '✓ en meta' : 'pasado'} tone={goalMet(goal, avg) ? 'ok' : 'warn'} />}
          </Row>
        );
      })}
    </Card>
  );
}

const EMOJIS = ['🔥', '💪', '👏', '🙌'];
function WorkoutCard({ w, urls, uid, onChange }: {
  w: Workout; urls: Record<string, string>; uid: string; onChange: () => void;
}) {
  const mine = w.reactions.find((r) => r.user_id === uid);
  const isMine = w.user_id === uid;
  const details = [w.activity, w.minutes != null && `${w.minutes} min`, w.km != null && `${w.km} km`]
    .filter(Boolean).join(' · ');
  const react = async (emoji: string) => {
    try {
      if (mine?.emoji === emoji) await removeReaction(uid, w.id);
      else await setReaction(uid, w.id, emoji);
      onChange();
    } catch (e) { showError(e); }
  };
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Body bold>{w.profiles?.name ?? '¿?'}</Body><Muted>{prettyDay(w.done_on)}</Muted>
      </Row>
      {details ? <Body>{details}</Body> : null}
      {w.note ? <Muted>{w.note}</Muted> : null}
      <Row>
        {w.media.map((p) => urls[p] && <Image key={p} source={{ uri: urls[p] }} style={s.photo} contentFit="cover" />)}
      </Row>
      <Row>
        {EMOJIS.map((e) => {
          const n = w.reactions.filter((r) => r.emoji === e).length;
          return (
            <Pressable key={e} disabled={isMine} onPress={() => react(e)}
              style={[s.reaction, mine?.emoji === e && s.reactionActive, isMine && { opacity: 0.6 }]}>
              <Text style={{ fontSize: 16 }}>{e}{n ? ` ${n}` : ''}</Text>
            </Pressable>
          );
        })}
      </Row>
    </Card>
  );
}

const s = StyleSheet.create({
  big: { fontSize: 26, fontWeight: '800', color: colors.text },
  photo: { width: 140, height: 140, borderRadius: 10, backgroundColor: colors.border },
  proof: { width: '100%', height: 260, borderRadius: 10, backgroundColor: colors.border },
  reaction: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  reactionActive: { borderColor: colors.brand, backgroundColor: '#FDEBE5' },
});
