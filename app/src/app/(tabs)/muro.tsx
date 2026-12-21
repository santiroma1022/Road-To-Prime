// Muro: las fotos del grupo elegido (entrenos, o capturas si es de menos pantalla).
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { GroupPicker } from '@/components/group-picker';
import { PhotoPager } from '@/components/photo-pager';
import { Reactions } from '@/components/reactions';
import { blob, colors, glass, glassStrong } from '@/components/theme';
import { Avatar, Blur, Button, Card, EmptyState, Loading, Row, Screen, T } from '@/components/ui';
import { activeGoal, goalMet, type Goal, type ScreenTime, type Workout } from '@/lib/db';
import { fmtMinutes, prettyDay, timeAgo, weekStart } from '@/lib/dates';
import { useFreshGroup } from '@/lib/current-group';
import { workoutLine } from '@/lib/progress';
import { useUserId } from '@/lib/session';

export default function Wall() {
  const uid = useUserId();
  const { groups, group, data, reload, error } = useFreshGroup();
  if (groups?.length !== 0 && !data && !error) return <Loading />;
  const training = group?.kind !== 'pantalla';
  const empty = !data || (training ? !data.workouts.length : !data.screen.length);
  return (
    <Screen title="Muro" tabs onRefresh={reload}>
      <GroupPicker />
      {error && <Card><T>No pudimos cargar el muro: {error}</T></Card>}
      {!group ? (
        !error && <EmptyState icon="photo" title="Primero, un grupo" text="Acá van a aparecer las fotos de tus amigos.">
          <Button title="Crear o unirme" variant="lime" onPress={() => router.push('/unirse')} />
        </EmptyState>
      ) : empty ? (
        !error && <EmptyState icon={training ? 'dumbbell' : 'phone'} title="Todavía no hay nada" text="¡Arrancá vos! El primero siempre motiva al resto.">
          <Button title={training ? 'Hacer check-in' : 'Subir captura'} variant="lime"
            onPress={() => router.push(training ? '/nuevo-entreno' : '/nueva-pantalla')} />
        </EmptyState>
      ) : (
        <View style={{ gap: 30, marginTop: 10 }}>
          {training
            ? data.workouts.map((w, i) => <WorkoutPost key={w.id} w={w} i={i} urls={data.urls} uid={uid} onChange={reload} />)
            : data.screen.map((r, i) => {
              const m = data.members.find((x) => x.user_id === r.user_id);
              return <ScreenPost key={r.user_id + r.day} r={r} i={i} url={data.urls[r.proof_path]} goal={activeGoal(data.goals, r.user_id, weekStart(r.day))}
                person={{ id: r.user_id, name: m?.profiles?.name ?? '¿?', avatar: m?.profiles?.avatar_path }} />;
            })}
        </View>
      )}
    </Screen>
  );
}

const TILT = ['-2deg', '1.5deg', '-1deg', '2deg'];
// La forma lima asoma detrás de una publicación de cada tres, para que no canse.
function Frame({ i, children }: { i: number; children: ReactNode }) {
  return (
    <View>
      {i % 3 === 0 && <View style={[blob(i / 3), s.shape, { transform: [{ rotate: '-10deg' }] }]} />}
      <View style={[s.post, { transform: [{ rotate: TILT[i % 4] }] }]}>{children}</View>
    </View>
  );
}

function WorkoutPost({ w, i, urls, uid, onChange }: { w: Workout; i: number; urls: Record<string, string>; uid: string; onChange: () => unknown }) {
  const name = w.profiles?.name ?? '¿?';
  const line = workoutLine(w);
  return (
    <Frame i={i}>
      <PhotoPager uris={w.media.map((p) => urls[p]).filter(Boolean)} onPress={() => router.push(`/entreno/${w.id}`)} />
      {line ? <View style={[s.tag, glass]}><T w="bold" size={13} numberOfLines={1}>{line}</T></View> : null}
      <View style={[s.info, glassStrong]}>
        <Blur radius={30} />
        <Row style={{ gap: 10 }}>
          <Avatar person={{ id: w.user_id, name, avatar: w.profiles?.avatar_path }} size={40} ring />
          <View style={{ flex: 1 }}>
            <T w="bold" size={16} numberOfLines={1}>{name}</T>
            <T size={13} color={colors.soft}>{timeAgo(w.created_at)}{lateDay(w)}</T>
          </View>
        </Row>
        {w.note ? <T numberOfLines={3}>{w.note}</T> : null}
        <Reactions w={w} uid={uid} onChange={onChange} />
      </View>
    </Frame>
  );
}
// Si lo cargó otro día, aclaramos cuándo entrenó.
const dayAR = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date(iso));
const lateDay = (w: Workout) => (w.done_on !== dayAR(w.created_at) ? ` · del ${prettyDay(w.done_on)}` : '');

function ScreenPost({ r, i, person, url, goal }: { r: ScreenTime; i: number; person: { id: string; name: string; avatar?: string | null }; url?: string; goal?: Goal }) {
  const met = goal ? goalMet(goal, r.minutes) : null;
  return (
    <Frame i={i}>
      <PhotoPager uris={url ? [url] : []} contain />
      <View style={[s.info, glassStrong]}>
        <Blur radius={30} />
        <Row style={{ gap: 10 }}>
          <Avatar person={person} size={40} ring />
          <View style={{ flex: 1 }}>
            <T w="bold" size={16} numberOfLines={1}>{person.name}</T>
            <T size={13} color={colors.soft}>{prettyDay(r.day)}{met == null ? '' : met ? ' · dentro de su meta' : ' · arriba de su meta'}</T>
          </View>
          <T w="display" size={24} color={met === false ? colors.ink : colors.lime}>{fmtMinutes(r.minutes)}</T>
        </Row>
      </View>
    </Frame>
  );
}

const s = StyleSheet.create({
  post: { width: '100%', aspectRatio: 350 / 500, borderRadius: 40, overflow: 'hidden', backgroundColor: colors.photo },
  shape: { position: 'absolute', left: -24, top: -18, width: '92%', height: '92%', backgroundColor: colors.lime, opacity: 0.85 },
  tag: { position: 'absolute', left: 16, top: 16, maxWidth: '70%', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: 'rgba(16,34,64,0.55)' },
  // Azul translúcido: el texto se lee igual sobre una foto clara y en Android, donde no hay desenfoque.
  info: { position: 'absolute', left: 14, right: 14, bottom: 14, borderRadius: 30, overflow: 'hidden', padding: 16, gap: 10, backgroundColor: 'rgba(16,34,64,0.45)' },
});
