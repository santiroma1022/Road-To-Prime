// Tu semana: tu meta en este grupo y lo que se propuso cada uno.
// Puede valer solo esta semana o repetirse todas las semanas (meta de largo plazo).
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Switch, View } from 'react-native';

import { NudgeButton } from '@/components/nudge-button';
import { colors } from '@/components/theme';
import { Avatar, Button, Card, Choice, Field, Label, Loading, RoundButton, Row, Screen, T, confirmAsk, showError } from '@/components/ui';
import { activeGoal, addMyGoal, deleteGoal, getGroup, groupGoals, groupMembers, type Direction, type Goal, type Group, type Member } from '@/lib/db';
import { fmtMinutes, weekLabel } from '@/lib/dates';
import { useUserId } from '@/lib/session';

export default function MyWeek() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState(3);
  const [direction, setDirection] = useState<Direction>('al_menos');
  const [longTerm, setLongTerm] = useState(true);

  const load = useCallback(async (first = false) => {
    try {
      const [g, gs, m] = await Promise.all([getGroup(id), groupGoals(id), groupMembers(id)]);
      if (!g) { showError('No encontramos ese grupo.'); return router.replace('/'); }
      if (first) {
        // Arrancamos desde tu meta actual, o desde un valor típico si todavía no tenés.
        const mine = activeGoal(gs, uid);
        const isScreen = g.kind === 'pantalla';
        setTarget(mine?.target ?? (isScreen ? 180 : 3));
        setDirection(mine?.direction ?? (isScreen ? 'como_maximo' : 'al_menos'));
      }
      setGroup(g); setGoals(gs); setMembers(m);
    } catch (e) { showError(e); }
  }, [id, uid]);
  useFocusEffect(useCallback(() => { load(true); }, [load]));
  if (!group) return <Loading />;

  const isScreen = group.kind === 'pantalla';
  const step = isScreen ? 15 : 1; // pantalla sube de a 15 minutos, entrenos de a 1
  const amount = (n: number) => (isScreen ? `${fmtMinutes(n)} por día` : `${n} entreno${n === 1 ? '' : 's'}`);
  const describe = (g: Goal) => `${g.direction === 'como_maximo' ? 'Como máximo' : 'Al menos'} ${amount(g.target)}`;
  const defaultTitle = isScreen ? 'Menos celular' : `Entrenar ${target} ${target === 1 ? 'vez' : 'veces'}`;
  const current = activeGoal(goals, uid);

  const save = async () => {
    await addMyGoal(uid, id, { title: title.trim() || defaultTitle, target, direction, longTerm });
    if (router.canGoBack()) router.back(); else router.replace('/');
  };
  const remove = async () => {
    if (!current || !(await confirmAsk('¿Borrar tu meta?'))) return;
    try { await deleteGoal(current.id); await load(); } catch (e) { showError(e); }
  };

  return (
    <Screen title="Tu semana" back sub={`${weekLabel()} · ${group.name}`} onRefresh={() => load()}
      footer={<Button title="Confirmar mi semana" onPress={save} />}>
      {current && (
        <Card strong style={{ transform: [{ rotate: '-1.5deg' }] }}>
          <Label>Tu meta de ahora</Label>
          <Row>
            <View style={{ flex: 1 }}>
              <T w="bold">{current.title}</T>
              <T size={13} color={colors.muted}>{describe(current)} · {current.ends_on ? 'solo esta semana' : 'todas las semanas'}</T>
            </View>
            <RoundButton icon="trash" label="Borrar meta" size={38} onPress={remove} />
          </Row>
        </Card>
      )}
      <Card style={{ gap: 16, marginTop: 4 }}>
        <Label>{current ? 'Cambiarla por' : isScreen ? 'Promedio por día' : 'Entrenos por semana'}</Label>
        <Row style={{ justifyContent: 'space-between' }}>
          <RoundButton icon="minus" label="Menos" size={48} onPress={() => setTarget((t) => Math.max(step, t - step))} />
          <T w="display" size={isScreen ? 34 : 48} color={colors.lime}>{isScreen ? fmtMinutes(target) : target}</T>
          <RoundButton icon="plus" label="Más" size={48} onPress={() => setTarget((t) => Math.min(isScreen ? 1440 : 21, t + step))} />
        </Row>
        <Choice<Direction> value={direction} onChange={setDirection} options={[
          { value: 'al_menos', label: 'Al menos' }, { value: 'como_maximo', label: 'Como máximo' }]} />
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <T w="bold">Repetir todas las semanas</T>
            <T size={13} color={colors.muted}>Si no, vale solo para esta.</T>
          </View>
          <Switch value={longTerm} onValueChange={setLongTerm} accessibilityLabel="Repetir todas las semanas"
            trackColor={{ true: colors.lime, false: 'rgba(255,255,255,0.25)' }} thumbColor={longTerm ? colors.bg : '#fff'}
            {...{ activeThumbColor: colors.bg }} />
        </Row>
        <Field label="Nombre (opcional)" value={title} onChangeText={setTitle} maxLength={60} placeholder={defaultTitle} />
      </Card>
      {members.length > 1 && <Label style={{ marginTop: 8 }}>Lo que se propuso el grupo</Label>}
      {members.filter((m) => m.user_id !== uid).map((m) => {
        const g = activeGoal(goals, m.user_id);
        const name = m.profiles?.name ?? '¿?';
        return (
          <Card key={m.user_id} style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 22, paddingVertical: 12, paddingHorizontal: 14 }}>
            <Avatar person={{ id: m.user_id, name, avatar: m.profiles?.avatar_path }} size={38} />
            <T size={14} color={g ? colors.ink : colors.muted} style={{ flex: 1 }}><T w="bold" size={14}>{name}</T> · {g ? describe(g).toLowerCase() : 'todavía no propuso'}</T>
            {!g && <NudgeButton groupId={id} to={m.user_id} kind="recordatorio" text="Avisarle" />}
          </Card>
        );
      })}
    </Screen>
  );
}
