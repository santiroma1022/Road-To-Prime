// La pantalla central de la app: un grupo. Primero se ve cómo viene cada uno esta semana y
// lo que hicieron los demás (el centro es el grupo, no tu progreso). Después, los miembros.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Platform, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PhotoPager } from '@/components/photo-pager';
import { colors, kindStyle, radius, shadow } from '@/components/theme';
import {
  Avatar, AvatarStack, Badge, Body, Button, Card, EmptyState, Fab, IconButton, Muted, Progress, Row, Section,
  confirmAsk, showError, showInfo, tap, type IconName,
} from '@/components/ui';
import {
  activeGoal, getGroup, goalMet, groupGoals, groupMembers, groupWorkouts, leaveGroup, removeReaction,
  screenTimes, setReaction, signedUrls,
  type Goal, type Group, type Member, type ScreenTime, type Workout,
} from '@/lib/db';
import { addDays, fmtMinutes, prettyDay, timeAgo, todayAR, weekLabel, weekStart } from '@/lib/dates';
import { useUserId } from '@/lib/session';

type Data = {
  group: Group; members: Member[]; goals: Goal[];
  workouts: Workout[]; screen: ScreenTime[]; urls: Record<string, string>;
};

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const insets = useSafeAreaInsets();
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

  if (!data) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  const { group, members, goals } = data;
  const k = kindStyle[group.kind];
  const isTraining = group.kind === 'entrenamiento';
  const nameOf = (u: string) => members.find((m) => m.user_id === u)?.profiles?.name ?? '¿?';
  const people = members.map((m) => ({ id: m.user_id, name: m.profiles?.name ?? '¿?' }));

  const invite = async () => {
    // En la web el link es la dirección de la página (https://...); en Expo Go empieza con exp://
    const link = Linking.createURL(`unirse/${group.invite_code}`);
    const message = `Sumate a "${group.name}" en Road To Prime: ${link}\n(o pegá este código en "Unirme": ${group.invite_code})`;
    if (Platform.OS === 'web' && !navigator.share) {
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
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor="#fff" onRefresh={async () => {
          setRefreshing(true); await load(); setRefreshing(false);
        }} />}>
        {/* Encabezado con el color del tipo de grupo */}
        <LinearGradient colors={k.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={[s.hero, { paddingTop: insets.top + 8 }]}>
          <IconButton icon="chevron-back" color="#fff" bg="rgba(255,255,255,0.2)" size={36} label="Volver"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <Row style={{ gap: 6, marginTop: 14 }}>
            <Ionicons name={k.icon} size={14} color="rgba(255,255,255,0.9)" />
            <Text style={s.heroKind}>{k.label.toUpperCase()}</Text>
          </Row>
          <Text style={s.heroName}>{group.name}</Text>
          <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
            <Row style={{ flexWrap: 'nowrap' }}>
              <AvatarStack people={people} size={28} />
              <Text style={s.heroSub}>{members.length} miembro{members.length === 1 ? '' : 's'}</Text>
            </Row>
            <Row style={{ flexWrap: 'nowrap' }}>
              <HeroButton icon="flag-outline" label="Mi meta" onPress={() => router.push(`/grupo/${id}/meta`)} />
              <HeroButton icon="person-add-outline" label="Invitar" onPress={invite} solid />
            </Row>
          </Row>
        </LinearGradient>

        <View style={s.body}>
          <Section right={<Muted small>{weekLabel()}</Muted>}>Esta semana</Section>
          {isTraining
            ? <TrainingWeek members={members} goals={goals} workouts={data.workouts} />
            : <ScreenWeek members={members} goals={goals} rows={data.screen} />}

          <Section>{isTraining ? 'Actividad' : 'Últimos 14 días'}</Section>
          {isTraining
            ? (data.workouts.length === 0
                ? <EmptyState icon="barbell" title="Nadie cargó entrenos todavía" text="¡Arrancá vos! El primero siempre motiva al resto." />
                : data.workouts.map((w) => <WorkoutPost key={w.id} w={w} urls={data.urls} uid={uid} onChange={load} />))
            : (data.screen.length === 0
                ? <EmptyState icon="phone-portrait" title="Nadie cargó su tiempo todavía" text="Cargá el de ayer con la captura del reporte de tu celular." />
                : data.screen.map((r) => (
                  <ScreenPost key={r.user_id + r.day} r={r} name={nameOf(r.user_id)} url={data.urls[r.proof_path]}
                    goal={activeGoal(goals, r.user_id)} />
                )))}

          <Section>Miembros</Section>
          <Card>
            {members.map((m) => (
              <Row key={m.user_id} style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <Avatar id={m.user_id} name={m.profiles?.name ?? '?'} size={40} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Row><Body bold>{m.profiles?.name ?? '¿?'}</Body>{m.role === 'admin' && <Badge text="admin" />}</Row>
                  <Muted small>{m.profiles?.bio || 'Sin metas a largo plazo todavía.'}</Muted>
                </View>
              </Row>
            ))}
          </Card>
          <Button title="Salir del grupo" variant="danger" icon="exit-outline" onPress={leave} />
        </View>
      </ScrollView>
      <Fab label={isTraining ? 'Cargar entreno' : 'Cargar tiempo'} color={k.color}
        onPress={() => router.push(isTraining ? `/nuevo-entreno?grupo=${id}` : '/nueva-pantalla')} />
    </View>
  );
}

function HeroButton({ icon, label, onPress, solid }: { icon: IconName; label: string; onPress: () => void; solid?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [s.heroBtn, solid && { backgroundColor: '#fff' }, pressed && { opacity: 0.8 }]}>
      <Ionicons name={icon} size={16} color={solid ? colors.ink : '#fff'} />
      <Text style={[s.heroBtnText, solid && { color: colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

// Fila de progreso de una persona: avatar, nombre, barra y detalle.
function ProgressRow({ id, name, detail, value, color, badge }: {
  id: string; name: string; detail: string; value: number; color: string; badge?: ReactNode;
}) {
  return (
    <Row style={{ flexWrap: 'nowrap' }}>
      <Avatar id={id} name={name} size={38} />
      <View style={{ flex: 1, gap: 6 }}>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <Body bold>{name}</Body>{badge}
        </Row>
        <Progress value={value} color={color} />
        <Muted small>{detail}</Muted>
      </View>
    </Row>
  );
}

// Resumen de Entrenamiento: entrenos de cada uno vs. su meta.
function TrainingWeek({ members, goals, workouts }: { members: Member[]; goals: Goal[]; workouts: Workout[] }) {
  const monday = weekStart();
  const count: Record<string, number> = {};
  for (const w of workouts) if (w.done_on >= monday) count[w.user_id] = (count[w.user_id] ?? 0) + 1;
  // Primero los que más hicieron: se ve quién viene moviéndose.
  const sorted = [...members].sort((a, b) => (count[b.user_id] ?? 0) - (count[a.user_id] ?? 0));
  return (
    <Card>
      {sorted.map((m) => {
        const n = count[m.user_id] ?? 0;
        const goal = activeGoal(goals, m.user_id);
        const met = goal ? goalMet(goal, n) : false;
        return (
          <ProgressRow key={m.user_id} id={m.user_id} name={m.profiles?.name ?? '¿?'}
            value={goal ? n / goal.target : Math.min(n / 4, 1)} color={met ? colors.ok : colors.brand}
            detail={goal ? `${n} de ${goal.target} entrenos · ${goal.title}` : `${n} entreno${n === 1 ? '' : 's'} · sin meta esta semana`}
            badge={goal ? <Badge text={met ? 'Cumplida' : 'En camino'} tone={met ? 'ok' : 'brand'} icon={met ? 'checkmark' : 'trending-up'} /> : undefined} />
        );
      })}
    </Card>
  );
}

// Resumen de Menos pantalla.
// SUPUESTO: la meta es un promedio diario en minutos (ej. "como máximo 180 min por día").
function ScreenWeek({ members, goals, rows }: { members: Member[]; goals: Goal[]; rows: ScreenTime[] }) {
  const monday = weekStart();
  const byUser: Record<string, number[]> = {};
  for (const r of rows) if (r.day >= monday) (byUser[r.user_id] ??= []).push(r.minutes);
  const avgOf = (u: string) => {
    const l = byUser[u] ?? [];
    return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null;
  };
  // Primero los que menos usaron el celular.
  const sorted = [...members].sort((a, b) => (avgOf(a.user_id) ?? 1e9) - (avgOf(b.user_id) ?? 1e9));
  return (
    <Card>
      {sorted.map((m) => {
        const avg = avgOf(m.user_id);
        const days = byUser[m.user_id]?.length ?? 0;
        const goal = activeGoal(goals, m.user_id);
        const met = goal && avg != null ? goalMet(goal, avg) : null;
        return (
          <ProgressRow key={m.user_id} id={m.user_id} name={m.profiles?.name ?? '¿?'}
            value={avg == null ? 0 : goal ? avg / goal.target : avg / 480}
            color={met === false ? colors.warn : colors.screen}
            detail={avg == null ? 'Sin datos esta semana'
              : `${fmtMinutes(avg)}/día${goal ? ` · máx. ${fmtMinutes(goal.target)}` : ''} · ${days} día${days === 1 ? '' : 's'}`}
            badge={met == null ? undefined : <Badge text={met ? 'En meta' : 'Pasado'} tone={met ? 'ok' : 'warn'} icon={met ? 'checkmark' : 'alert'} />} />
        );
      })}
    </Card>
  );
}

const EMOJIS = ['🔥', '💪', '👏', '🙌'];
function WorkoutPost({ w, urls, uid, onChange }: {
  w: Workout; urls: Record<string, string>; uid: string; onChange: () => void;
}) {
  const mine = w.reactions.find((r) => r.user_id === uid);
  const isMine = w.user_id === uid;
  const photos = w.media.map((p) => urls[p]).filter(Boolean);
  const react = async (emoji: string) => {
    tap();
    try {
      if (mine?.emoji === emoji) await removeReaction(uid, w.id);
      else await setReaction(uid, w.id, emoji);
      onChange();
    } catch (e) { showError(e); }
  };
  const name = w.profiles?.name ?? '¿?';
  const lateDay = w.done_on !== w.created_at.slice(0, 10) ? ` · del ${prettyDay(w.done_on)}` : '';
  return (
    <View style={s.post}>
      <Row style={[s.postHead, { flexWrap: 'nowrap' }]}>
        <Avatar id={w.user_id} name={name} size={40} />
        <View style={{ flex: 1 }}>
          <Body bold>{name}</Body>
          <Muted small>{timeAgo(w.created_at)}{lateDay}</Muted>
        </View>
      </Row>
      {photos.length > 0 && <PhotoPager uris={photos} />}
      <View style={s.postBody}>
        {(w.activity || w.minutes != null || w.km != null) && (
          <Row>
            {w.activity ? <Text style={s.activity}>{w.activity}</Text> : null}
            {w.minutes != null && <Stat icon="time-outline" text={`${w.minutes} min`} />}
            {w.km != null && <Stat icon="navigate-outline" text={`${w.km} km`} />}
          </Row>
        )}
        {w.note ? <Body>{w.note}</Body> : null}
        <Row>
          {EMOJIS.map((e) => {
            const n = w.reactions.filter((r) => r.emoji === e).length;
            const on = mine?.emoji === e;
            if (isMine && !n) return null; // en tu propio entreno solo ves las que te dieron
            return (
              <Pressable key={e} disabled={isMine} onPress={() => react(e)}
                style={({ pressed }) => [s.reaction, on && s.reactionOn, pressed && { transform: [{ scale: 0.94 }] }]}>
                <Text style={{ fontSize: 17 }}>{e}</Text>
                {n > 0 && <Text style={[s.reactionN, on && { color: colors.brandDark }]}>{n}</Text>}
              </Pressable>
            );
          })}
          {isMine && w.reactions.length === 0 && <Muted small>Todavía sin reacciones</Muted>}
        </Row>
      </View>
    </View>
  );
}

function ScreenPost({ r, name, url, goal }: { r: ScreenTime; name: string; url?: string; goal?: Goal }) {
  const met = goal ? goalMet(goal, r.minutes) : null;
  return (
    <View style={s.post}>
      <Row style={[s.postHead, { flexWrap: 'nowrap' }]}>
        <Avatar id={r.user_id} name={name} size={40} />
        <View style={{ flex: 1 }}>
          <Body bold>{name}</Body>
          <Muted small>{prettyDay(r.day)}</Muted>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[s.big, { color: met === false ? colors.warn : colors.screen }]}>{fmtMinutes(r.minutes)}</Text>
          {met != null && <Muted small>{met ? 'dentro de la meta' : 'arriba de la meta'}</Muted>}
        </View>
      </Row>
      {url && <PhotoPager uris={[url]} aspect={3 / 4} contain />}
    </View>
  );
}

function Stat({ icon, text }: { icon: IconName; text: string }) {
  return (
    <Row style={{ gap: 4 }}>
      <Ionicons name={icon} size={15} color={colors.muted} />
      <Text style={{ color: colors.muted, fontWeight: '700' }}>{text}</Text>
    </Row>
  );
}

const s = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingBottom: 22, gap: 4, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroKind: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  heroName: { color: '#fff', fontSize: 32, fontWeight: '800', letterSpacing: -0.6 },
  heroSub: { color: 'rgba(255,255,255,0.95)', fontWeight: '700', fontSize: 13 },
  heroBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.22)' },
  heroBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  body: { padding: 16, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' },
  post: { backgroundColor: '#fff', borderRadius: radius.lg, overflow: 'hidden', ...shadow },
  postHead: { padding: 14, gap: 10 },
  postBody: { padding: 14, gap: 10 },
  activity: { fontSize: 17, fontWeight: '800', color: colors.ink },
  reaction: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: '#F4F2EE', borderWidth: 1.5, borderColor: 'transparent' },
  reactionOn: { backgroundColor: colors.brandSoft, borderColor: colors.brand },
  reactionN: { fontWeight: '800', color: colors.muted },
  big: { fontSize: 20, fontWeight: '800' },
});
