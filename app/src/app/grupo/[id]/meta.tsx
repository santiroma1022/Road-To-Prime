// Tu meta en este grupo: se propone al principio de la semana.
// Puede valer solo esta semana o repetirse todas las semanas (meta de largo plazo).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';

import { colors, kindStyle } from '@/components/theme';
import { Body, Button, Card, Choice, Field, IconButton, Muted, Row, Screen, Section, showError } from '@/components/ui';
import { addMyGoal, deleteGoal, getGroup, groupGoals, type Direction, type Goal } from '@/lib/db';
import { fmtMinutes } from '@/lib/dates';
import { useUserId } from '@/lib/session';

export default function MyGoal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const [isScreen, setIsScreen] = useState(false);
  const [mine, setMine] = useState<Goal[]>([]);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState(3);
  const [direction, setDirection] = useState<Direction>('al_menos');
  const [longTerm, setLongTerm] = useState(false);

  const load = useCallback(async () => {
    try {
      const [g, goals] = await Promise.all([getGroup(id), groupGoals(id)]);
      const screen = g?.kind === 'pantalla';
      setIsScreen(screen);
      if (screen) {
        setDirection('como_maximo'); setLongTerm(true);
        setTitle((t) => t || 'Menos celular'); setTarget((t) => (t === 3 ? 180 : t));
      }
      setMine(goals.filter((x) => x.user_id === uid));
    } catch (e) { showError(e); }
  }, [id, uid]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const color = isScreen ? colors.screen : colors.brand;
  const step = isScreen ? 15 : 1;           // pantalla sube de a 15 minutos, entrenos de a 1
  const save = async () => {
    try {
      await addMyGoal(uid, id, { title: title.trim() || defaultTitle(), target, direction, longTerm });
      router.back();
    } catch (e) { showError(e); }
  };
  const defaultTitle = () => (isScreen ? 'Menos celular' : `Entrenar ${target} veces`);
  const remove = async (goalId: string) => {
    try { await deleteGoal(goalId); load(); } catch (e) { showError(e); }
  };
  const describe = (g: Goal) =>
    `${g.direction === 'como_maximo' ? 'Como máximo' : 'Al menos'} ${isScreen ? fmtMinutes(g.target) + ' por día' : g.target + ' entrenos'}` +
    (g.ends_on ? ' · solo esa semana' : ' · todas las semanas');

  return (
    <Screen>
      <Section>{isScreen ? 'Promedio por día' : 'Entrenos esta semana'}</Section>
      <Card style={{ alignItems: 'center' }}>
        <Row style={{ gap: 24, flexWrap: 'nowrap' }}>
          <IconButton icon="remove" bg={kindStyle[isScreen ? 'pantalla' : 'entrenamiento'].soft} color={color} size={48}
            onPress={() => setTarget((t) => Math.max(step, t - step))} label="Menos" />
          <View style={{ alignItems: 'center', minWidth: 120 }}>
            <Text style={{ fontSize: 44, fontWeight: '900', color }}>{isScreen ? fmtMinutes(target) : target}</Text>
            <Muted small>{direction === 'como_maximo' ? 'como máximo' : 'como mínimo'}</Muted>
          </View>
          <IconButton icon="add" bg={kindStyle[isScreen ? 'pantalla' : 'entrenamiento'].soft} color={color} size={48}
            onPress={() => setTarget((t) => t + step)} label="Más" />
        </Row>
        <Choice value={direction} onChange={setDirection} color={color} options={[
          { value: 'al_menos', label: 'Al menos' }, { value: 'como_maximo', label: 'Como máximo' }]} />
      </Card>

      <Card>
        <Field label="Nombre de la meta (opcional)" value={title} onChangeText={setTitle} maxLength={60}
          placeholder={defaultTitle()} />
        <Pressable onPress={() => setLongTerm(!longTerm)}>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
            <View style={{ flex: 1 }}>
              <Body bold>Repetir todas las semanas</Body>
              <Muted small>Si no, vale solo para esta semana.</Muted>
            </View>
            <Switch value={longTerm} onValueChange={setLongTerm} trackColor={{ true: color }} />
          </Row>
        </Pressable>
      </Card>
      <Button title="Guardar meta" icon="flag" color={color} onPress={save} disabled={!(target > 0)} />
      <Muted small center>Si tenés más de una meta activa, el grupo ve la más nueva.</Muted>

      {mine.length > 0 && <Section>Tus metas en este grupo</Section>}
      {mine.map((g) => (
        <Card key={g.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="flag" size={20} color={color} />
          <View style={{ flex: 1 }}><Body bold>{g.title}</Body><Muted small>{describe(g)}</Muted></View>
          <IconButton icon="trash-outline" color={colors.danger} bg="#FBEAEA" onPress={() => remove(g.id)} label="Borrar" />
        </Card>
      ))}
    </Screen>
  );
}
