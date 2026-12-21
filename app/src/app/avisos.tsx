// Avisos: los alientos y recordatorios que te mandaron, y las reacciones a tus entrenos.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { colors } from '@/components/theme';
import { Avatar, Card, EmptyState, Loading, Screen, T, showError } from '@/components/ui';
import { myNotices, type Notice } from '@/lib/db';
import { timeAgo } from '@/lib/dates';
import { useUserId } from '@/lib/session';

export default function Notices() {
  const uid = useUserId();
  const [list, setList] = useState<Notice[] | null>(null);
  const load = useCallback(() => myNotices(uid).then(setList).catch((e) => { showError(e); setList((l) => l ?? []); }), [uid]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  if (!list) return <Loading />;
  return (
    <Screen title="Avisos" back onRefresh={load}>
      {!list.length && <EmptyState icon="bell" title="Nada por ahora" text="Acá te llegan los alientos y las reacciones de tus amigos." />}
      {list.map((n) => (
        <Pressable key={n.key} disabled={!n.workoutId} onPress={() => router.push(`/entreno/${n.workoutId!}`)}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 24, padding: 14 }}>
            <Avatar person={n.from} size={40} />
            <View style={{ flex: 1 }}>
              <T size={14}><T w="bold" size={14}>{n.from.name}</T> {n.text}</T>
              <T size={13} color={colors.muted}>{timeAgo(n.at)}</T>
            </View>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
