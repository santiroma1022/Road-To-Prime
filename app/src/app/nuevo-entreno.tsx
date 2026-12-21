// Check-in: foto de prueba obligatoria + datos + en qué grupos publicarlo.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { PhotoPicker } from '@/components/photo-picker';
import { colors, font } from '@/components/theme';
import { Button, Card, Chip, Choice, Field, Label, RoundButton, Row, Screen, T, Wrap, showError, tap } from '@/components/ui';
import { activeGoal, addWorkout, groupGoals, groupWorkouts, myGroups, type Group, type LocalFile } from '@/lib/db';
import { addDays, prettyDay, todayAR, weekStart } from '@/lib/dates';
import { useCurrentGroup } from '@/lib/current-group';
import { useUserId } from '@/lib/session';

const ACTIVITIES = ['Gym', 'Correr', 'Fútbol', 'Bici', 'Natación', 'Caminar', 'Yoga'];
const WITH_KM = ['Correr', 'Bici', 'Natación', 'Caminar'];

// Los días que se pueden cargar: desde el lunes de esta semana hasta hoy (regla de la base).
function daysThisWeek(): string[] {
  const out: string[] = [];
  for (let d = todayAR(); d >= weekStart(); d = addDays(d, -1)) out.push(d);
  return out;
}
const num = (t: string) => (t.trim() === '' ? null : Number(t.replace(',', '.')));

export default function CheckIn() {
  const { grupo } = useLocalSearchParams<{ grupo?: string }>();
  const uid = useUserId();
  const { select } = useCurrentGroup();
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [activity, setActivity] = useState('');
  const [other, setOther] = useState(false);
  const [minutes, setMinutes] = useState('');
  const [km, setKm] = useState('');
  const [note, setNote] = useState('');
  const [day, setDay] = useState(todayAR());
  const [groups, setGroups] = useState<Group[]>([]);
  const [selected, setSelected] = useState<string[]>(grupo ? [grupo] : []);

  useEffect(() => {
    myGroups(uid).then((g) => {
      const training = g.filter((x) => x.kind === 'entrenamiento');
      setGroups(training);
      // Por defecto se publica en todos tus grupos de entreno.
      if (!grupo) setSelected(training.map((x) => x.id));
    }).catch(showError);
  }, [uid, grupo]);

  const toggle = (gid: string) => setSelected((s) => (s.includes(gid) ? s.filter((x) => x !== gid) : [...s, gid]));
  const addMinutes = (n: number) => setMinutes((m) => String(Math.min(600, Math.max(0, (num(m) || 0) + n))));
  const showKm = other || WITH_KM.includes(activity);

  const publish = async () => {
    const mins = num(minutes), dist = showKm ? num(km) : null;
    if (Number.isNaN(mins) || Number.isNaN(dist)) throw new Error('Revisá los minutos y los km: van solo números.');
    await addWorkout(uid, { activity: activity.trim(), minutes: mins || null, km: dist, note: note.trim(), done_on: day, files, groupIds: selected });
    // ¿Con este entreno llegaste justo a tu meta en algún grupo? Si falla la cuenta no importa: ya se publicó.
    const hit = await Promise.all(selected.map(async (gid) => {
      const goal = activeGoal(await groupGoals(gid), uid);
      if (goal?.direction !== 'al_menos') return null;
      const n = (await groupWorkouts(gid)).filter((w) => w.user_id === uid && w.done_on >= weekStart()).length;
      return n === goal.target ? { gid, n } : null;
    })).then((l) => l.find(Boolean)).catch(() => null);
    if (hit) {
      select(hit.gid);
      router.replace(`/meta-cumplida?n=${hit.n}&meta=${hit.n}`);
    } else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Screen title="Check-in" close
      footer={<Button title="Publicar" onPress={publish} disabled={files.length === 0 || selected.length === 0} />}>
      <PhotoPicker files={files} onChange={setFiles} label="Elegir foto" />
      {files.length === 0 && <T size={13} color={colors.muted}>La foto es obligatoria: es la prueba de que entrenaste.</T>}

      <Label style={{ marginTop: 6 }}>Actividad</Label>
      <Wrap>
        {ACTIVITIES.map((a) => <Chip key={a} text={a} on={!other && activity === a} onPress={() => { setOther(false); setActivity(activity === a ? '' : a); }} />)}
        <Chip text="+ Otra" on={other} onPress={() => { setOther(!other); setActivity(''); }} />
      </Wrap>
      {other && <Field label="¿Cuál?" value={activity} onChangeText={setActivity} maxLength={20} placeholder="Ej: Pádel" autoFocus />}

      <Card strong style={{ borderRadius: 26, paddingVertical: 0, paddingHorizontal: 14, gap: 0 }}>
        <Row style={{ height: 58, justifyContent: 'space-between' }}>
          <T w="bold">Tiempo</T>
          <Row style={{ gap: 6 }}>
            <RoundButton icon="minus" label="Menos minutos" size={34} onPress={() => { tap(); addMinutes(-5); }} />
            <TextInput value={minutes} onChangeText={setMinutes} keyboardType="number-pad" maxLength={3} placeholder="–"
              placeholderTextColor={colors.faint} accessibilityLabel="Minutos" style={s.number} />
            <T size={13} color={colors.muted}>min</T>
            <RoundButton icon="plus" label="Más minutos" size={34} onPress={() => { tap(); addMinutes(5); }} />
          </Row>
        </Row>
        {showKm && (
          <Row style={{ height: 58, justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.line }}>
            <T w="bold">Distancia</T>
            <Row style={{ gap: 6 }}>
              <TextInput value={km} onChangeText={setKm} keyboardType="decimal-pad" maxLength={5} placeholder="–"
                placeholderTextColor={colors.faint} accessibilityLabel="Kilómetros" style={s.number} />
              <T size={13} color={colors.muted}>km</T>
            </Row>
          </Row>
        )}
      </Card>

      <Field label="Comentario" value={note} onChangeText={setNote} maxLength={280} multiline placeholder="¿Cómo te fue? (opcional)" />

      <Label style={{ marginTop: 6 }}>¿Cuándo?</Label>
      <Choice value={day} onChange={setDay} options={daysThisWeek().map((d) => ({ value: d, label: prettyDay(d) }))} />

      <Label style={{ marginTop: 6 }}>Publicar en</Label>
      <Wrap>{groups.map((g) => <Chip key={g.id} text={g.name} on={selected.includes(g.id)} onPress={() => toggle(g.id)} />)}</Wrap>
    </Screen>
  );
}

const s = StyleSheet.create({
  number: { width: 58, height: 44, textAlign: 'center', fontFamily: font.display, fontSize: 20, color: colors.ink },
});
