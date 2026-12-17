// Tu meta en este grupo: se propone al principio de la semana.
// Puede valer solo esta semana o repetirse todas las semanas (meta de largo plazo).
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Switch, View } from 'react-native';

import { Body, Button, Card, Choice, Field, H2, Muted, Row, Screen, colors, showError } from '@/components/ui';
import { addMyGoal, deleteGoal, getGroup, groupGoals, type Direction, type Goal } from '@/lib/db';
import { fmtMinutes } from '@/lib/dates';
import { useUserId } from '@/lib/session';

export default function MyGoal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const [isScreen, setIsScreen] = useState(false);
  const [mine, setMine] = useState<Goal[]>([]);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [direction, setDirection] = useState<Direction>('al_menos');
  const [longTerm, setLongTerm] = useState(false);

  const load = useCallback(async () => {
    try {
      const [g, goals] = await Promise.all([getGroup(id), groupGoals(id)]);
      const screen = g?.kind === 'pantalla';
      setIsScreen(screen);
      if (screen) { setDirection('como_maximo'); setLongTerm(true); setTitle((t) => t || 'Menos celular'); }
      setMine(goals.filter((x) => x.user_id === uid));
    } catch (e) { showError(e); }
  }, [id, uid]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    try {
      await addMyGoal(uid, id, { title: title.trim(), target: Number(target), direction, longTerm });
      router.back();
    } catch (e) { showError(e); }
  };
  const remove = async (goalId: string) => {
    try { await deleteGoal(goalId); load(); } catch (e) { showError(e); }
  };
  const describe = (g: Goal) =>
    `${g.direction === 'como_maximo' ? 'Como máximo' : 'Al menos'} ${isScreen ? fmtMinutes(g.target) + ' por día' : g.target + ' entrenos'}` +
    (g.ends_on ? ` · semana del ${g.starts_on}` : ' · todas las semanas');

  return (
    <Screen>
      <Card>
        <H2>Nueva meta</H2>
        <Field label="Meta" value={title} onChangeText={setTitle} maxLength={60}
          placeholder={isScreen ? 'Menos celular' : 'Ej: Entrenar 4 veces'} />
        <Choice value={direction} onChange={setDirection} options={[
          { value: 'al_menos', label: 'Al menos' }, { value: 'como_maximo', label: 'Como máximo' }]} />
        <Field label={isScreen ? 'Minutos por día (promedio de la semana)' : 'Cantidad de entrenos en la semana'}
          value={target} onChangeText={setTarget} keyboardType="number-pad" placeholder={isScreen ? '180' : '4'} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Body>Repetir todas las semanas</Body>
          <Switch value={longTerm} onValueChange={setLongTerm} trackColor={{ true: colors.brand }} />
        </Row>
        <Button title="Guardar meta" onPress={save} disabled={!title.trim() || !(Number(target) > 0)} />
        <Muted small>Si tenés más de una meta activa, el grupo ve la más nueva.</Muted>
      </Card>
      {mine.length > 0 && <H2>Tus metas en este grupo</H2>}
      {mine.map((g) => (
        <Card key={g.id}>
          <View><Body bold>{g.title}</Body><Muted small>{describe(g)}</Muted></View>
          <Button title="Borrar" variant="danger" onPress={() => remove(g.id)} />
        </Card>
      ))}
    </Screen>
  );
}
