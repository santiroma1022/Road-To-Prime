// Cargar un entreno: datos + foto de prueba obligatoria + en qué grupos publicarlo.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';

import { PhotoPicker } from '@/components/photo-picker';
import { Button, Card, Choice, Field, Muted, Row, Screen, colors, showError } from '@/components/ui';
import { addWorkout, myGroups, type Group, type LocalFile } from '@/lib/db';
import { addDays, prettyDay, todayAR, weekStart } from '@/lib/dates';
import { useUserId } from '@/lib/session';

// Los días que se pueden cargar: desde el lunes de esta semana hasta hoy (regla de la base).
function daysThisWeek(): string[] {
  const out: string[] = [];
  for (let d = todayAR(); d >= weekStart(); d = addDays(d, -1)) out.push(d);
  return out;
}

export default function NewWorkout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const [activity, setActivity] = useState('');
  const [minutes, setMinutes] = useState('');
  const [km, setKm] = useState('');
  const [note, setNote] = useState('');
  const [day, setDay] = useState(todayAR());
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selected, setSelected] = useState<string[]>([id]);

  useEffect(() => {
    myGroups(uid).then((g) => setGroups(g.filter((x) => x.kind === 'entrenamiento'))).catch(showError);
  }, [uid]);

  const toggle = (gid: string) =>
    setSelected((s) => (s.includes(gid) ? s.filter((x) => x !== gid) : [...s, gid]));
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
      <Card>
        <Field label="Qué hiciste" value={activity} onChangeText={setActivity} maxLength={20} placeholder="Ej: Gym, correr, fútbol" />
        <Row>
          <Field label="Minutos" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" placeholder="opcional" />
          <Field label="Km" value={km} onChangeText={setKm} keyboardType="decimal-pad" placeholder="opcional" />
        </Row>
        <Muted small>Día (solo de esta semana: se cargan hasta el domingo)</Muted>
        <Choice value={day} onChange={setDay} options={daysThisWeek().map((d) => ({ value: d, label: prettyDay(d) }))} />
        <Field label="Comentario" value={note} onChangeText={setNote} maxLength={280} multiline placeholder="opcional" />
      </Card>
      <Card>
        <Muted small>Foto de prueba (obligatoria, hasta 4)</Muted>
        <PhotoPicker files={files} onChange={setFiles} />
      </Card>
      <Card>
        <Muted small>Publicar en</Muted>
        <Row>
          {groups.map((g) => (
            <Pressable key={g.id} onPress={() => toggle(g.id)}
              style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1,
                borderColor: selected.includes(g.id) ? colors.brand : colors.border,
                backgroundColor: selected.includes(g.id) ? '#FDEBE5' : '#fff' }}>
              <Text>{selected.includes(g.id) ? '✓ ' : ''}{g.name}</Text>
            </Pressable>
          ))}
        </Row>
      </Card>
      <Button title="Publicar entreno" onPress={publish} disabled={files.length === 0 || selected.length === 0} />
      {files.length === 0 && <Muted small>Agregá al menos una foto para poder publicar.</Muted>}
    </Screen>
  );
}
