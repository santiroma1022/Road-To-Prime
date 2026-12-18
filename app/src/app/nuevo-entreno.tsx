// Cargar un entreno: foto de prueba obligatoria + datos + en qué grupos publicarlo.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PhotoPicker } from '@/components/photo-picker';
import { colors, radius } from '@/components/theme';
import { Button, Card, Choice, Field, Muted, Row, Screen, Section, showError, tap } from '@/components/ui';
import { addWorkout, myGroups, type Group, type LocalFile } from '@/lib/db';
import { addDays, prettyDay, todayAR, weekStart } from '@/lib/dates';
import { useUserId } from '@/lib/session';

const ACTIVITIES = ['Gym', 'Correr', 'Fútbol', 'Bici', 'Natación', 'Caminar', 'Yoga'];

// Los días que se pueden cargar: desde el lunes de esta semana hasta hoy (regla de la base).
function daysThisWeek(): string[] {
  const out: string[] = [];
  for (let d = todayAR(); d >= weekStart(); d = addDays(d, -1)) out.push(d);
  return out;
}

export default function NewWorkout() {
  const { grupo } = useLocalSearchParams<{ grupo?: string }>();
  const uid = useUserId();
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [activity, setActivity] = useState('');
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
      // Si entraste desde la pestaña "Cargar", por defecto se publica en todos tus grupos de entreno.
      if (!grupo) setSelected(training.map((x) => x.id));
    }).catch(showError);
  }, [uid, grupo]);

  const toggle = (gid: string) => {
    tap();
    setSelected((s) => (s.includes(gid) ? s.filter((x) => x !== gid) : [...s, gid]));
  };
  const num = (t: string) => (t.trim() === '' ? null : Number(t.replace(',', '.')));

  const publish = async () => {
    try {
      await addWorkout(uid, { activity: activity.trim(), minutes: num(minutes), km: num(km),
        note: note.trim(), done_on: day, files, groupIds: selected });
      router.back();
    } catch (e) { showError(e); }
  };

  return (
    <Screen>
      <Section>Foto de prueba</Section>
      <PhotoPicker files={files} onChange={setFiles} label="Elegir foto" />
      {files.length === 0 && <Muted small>Es obligatoria: es la prueba de que entrenaste.</Muted>}

      <Section>¿Qué hiciste?</Section>
      <Card>
        <Row>
          {ACTIVITIES.map((a) => {
            const on = activity === a;
            return (
              <Pressable key={a} onPress={() => { tap(); setActivity(on ? '' : a); }}
                style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1.5,
                  borderColor: on ? colors.brand : colors.border, backgroundColor: on ? colors.brand : '#fff' }}>
                <Text style={{ fontWeight: '700', color: on ? '#fff' : colors.ink }}>{a}</Text>
              </Pressable>
            );
          })}
        </Row>
        <Field label="Otra actividad" value={ACTIVITIES.includes(activity) ? '' : activity}
          onChangeText={setActivity} maxLength={20} placeholder="Ej: Pádel" />
        <Row style={{ flexWrap: 'nowrap' }}>
          <Field label="Minutos" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" placeholder="opcional" />
          <Field label="Km" value={km} onChangeText={setKm} keyboardType="decimal-pad" placeholder="opcional" />
        </Row>
        <Field label="Comentario" value={note} onChangeText={setNote} maxLength={280} multiline placeholder="¿Cómo te fue? (opcional)" />
      </Card>

      <Section>¿Cuándo?</Section>
      <Choice value={day} onChange={setDay} options={daysThisWeek().map((d) => ({ value: d, label: prettyDay(d) }))} />
      <Muted small>Se cargan entrenos de esta semana, hasta el domingo a la noche.</Muted>

      <Section>Publicar en</Section>
      <Card padded={false}>
        {groups.map((g, i) => {
          const on = selected.includes(g.id);
          return (
            <Pressable key={g.id} onPress={() => toggle(g.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16,
                borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
              <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? colors.brand : colors.faint} />
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink, flex: 1 }}>{g.name}</Text>
            </Pressable>
          );
        })}
      </Card>

      <View style={{ height: 4 }} />
      <Button title="Publicar entreno" icon="send" onPress={publish} disabled={files.length === 0 || selected.length === 0} />
    </Screen>
  );
}
