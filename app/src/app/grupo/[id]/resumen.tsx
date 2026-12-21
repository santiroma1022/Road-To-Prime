// Resumen de la semana que cerró y voto a quien más se esforzó (tabla weekly_votes).
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { colors, glass, glassLime } from '@/components/theme';
import { Avatar, Button, Card, Loading, Row, Screen, T, showError, tap } from '@/components/ui';
import { castVote, getGroup, groupGoals, groupMembers, groupWorkouts, weekVotes, type Goal, type Group, type Member, type Vote, type Workout } from '@/lib/db';
import { addDays, weekLabel, weekStart } from '@/lib/dates';
import { trainingWeek, type Standing } from '@/lib/progress';
import { useUserId } from '@/lib/session';

type Data = { group: Group; members: Member[]; goals: Goal[]; workouts: Workout[]; votes: Vote[] };

export default function Summary() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const week = addDays(weekStart(), -7);
  const [d, setD] = useState<Data | null>(null);
  const [pick, setPick] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [group, members, goals, workouts, votes] = await Promise.all([
        getGroup(id), groupMembers(id), groupGoals(id), groupWorkouts(id), weekVotes(id, week)]);
      if (!group) { showError('No encontramos ese grupo.'); return router.replace('/'); }
      setD({ group, members, goals, workouts, votes });
      setPick((p) => p ?? votes.find((v) => v.voter === uid)?.voted_for ?? null);
    } catch (e) { showError(e); }
  }, [id, uid, week]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  if (!d) return <Loading />;

  const rows = trainingWeek(d.members, d.goals, d.workouts, uid, week);
  const photos = d.workouts.filter((w) => w.done_on >= week && w.done_on <= addDays(week, 6)).reduce((a, w) => a + w.media.length, 0);
  const stats: [string | number, string][] = [
    [`${rows.filter((r) => r.met).length} de ${rows.length}`, 'cumplieron lo suyo'],
    [rows.reduce((a, r) => a + (r.value ?? 0), 0), 'entrenos'], [photos, 'fotos subidas'],
  ];
  const mine = d.votes.find((v) => v.voter === uid)?.voted_for;
  const others = rows.filter((r) => r.id !== uid);
  const picked = others.find((r) => r.id === pick);
  const votesFor = (who: string) => d.votes.filter((v) => v.voted_for === who).length;
  const detail = (r: Standing) => [r.goal ? `${r.value} de ${r.goal.target}` : `${r.value} entreno${r.value === 1 ? '' : 's'}`,
    r.minutes ? `${r.minutes} min` : '', votesFor(r.id) ? `${votesFor(r.id)} voto${votesFor(r.id) === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ');

  return (
    <Screen title="Resumen" back sub={`Semana del ${weekLabel(week)} · ${d.group.name}`} onRefresh={load}
      footer={others.length > 0 && (
        <Button title={!picked ? 'Elegí a alguien' : mine === picked.id ? `Votaste a ${picked.name}` : `Votar a ${picked.name}`}
          disabled={!picked || mine === picked.id} onPress={async () => { await castVote(uid, id, week, picked!.id); await load(); }} />
      )}>
      <Card strong style={{ flexDirection: 'row', minHeight: 116, alignItems: 'center', marginVertical: 4, transform: [{ rotate: '-1.5deg' }] }}>
        {stats.map(([n, t], i) => (
          <View key={t} style={{ flex: i === 0 ? 1.3 : 1 }}>
            <T w="display" size={30} color={i ? colors.ink : colors.lime} numberOfLines={1}>{n}</T><T size={12} color={colors.soft}>{t}</T>
          </View>
        ))}
      </Card>
      <T w="display" size={22} style={{ marginTop: 6 }}>¿Quién le puso más?</T>
      <T size={14} color={colors.muted} style={{ marginTop: -6 }}>
        {others.length ? 'No es quién hizo más: es quién más se esforzó con lo suyo. No podés votarte.' : 'Cuando se sumen tus amigos van a poder votarse acá.'}
      </T>
      {others.map((r) => {
        const on = r.id === pick;
        return (
          <Pressable key={r.id} onPress={() => { tap(); setPick(r.id); }} accessibilityRole="radio" accessibilityState={{ checked: on }}>
            <Row style={[on ? glassLime : glass, { minHeight: 64, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 8 }]}>
              <Avatar person={r} size={40} />
              <View style={{ flex: 1 }}><T w="bold">{r.name}</T><T size={13} color={on ? colors.limeText : colors.muted}>{detail(r)}</T></View>
              {mine === r.id && <T w="bold" size={13} color={colors.lime}>Tu voto</T>}
            </Row>
          </Pressable>
        );
      })}
    </Screen>
  );
}
