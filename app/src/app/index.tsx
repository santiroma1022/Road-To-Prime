// Inicio: tus grupos. Desde acá creás uno nuevo o te unís con un link.
import { Link, Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, Text } from 'react-native';

import { Badge, Button, Card, H2, Muted, Row, Screen, colors, showError } from '@/components/ui';
import { KIND_LABEL, joinGroup, myGroups, type Group } from '@/lib/db';
import { takePendingInvite } from '@/lib/pending-invite';
import { useSession, useUserId } from '@/lib/session';


export default function Home() {
  const uid = useUserId();
  const { profile } = useSession();
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      // ¿Venía de un link de invitación antes de iniciar sesión? Lo usamos ahora.
      const pending = await takePendingInvite();
      if (pending) {
        const gid = await joinGroup(pending).catch((e) => { showError(e); return null; });
        if (gid) return router.push(`/grupo/${gid}`);
      }
      setGroups(await myGroups(uid));
    } catch (e) { showError(e); }
  }, [uid]);

  // useFocusEffect: recarga cada vez que volvés a esta pantalla.
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen refresh={<RefreshControl refreshing={refreshing} onRefresh={async () => {
      setRefreshing(true); await load(); setRefreshing(false);
    }} />}>
      <Stack.Screen options={{ headerRight: () => (
        <Link href="/perfil" asChild><Pressable><Text style={{ color: colors.brand, fontWeight: '600' }}>
          {profile?.name ?? 'Perfil'}</Text></Pressable></Link>
      ) }} />
      <H2>Tus grupos</H2>
      {groups === null ? <Muted>Cargando…</Muted>
        : groups.length === 0 ? <Muted>Todavía no estás en ningún grupo. Creá uno o pedile el link a un amigo.</Muted>
        : groups.map((g) => (
          <Pressable key={g.id} onPress={() => router.push(`/grupo/${g.id}`)}>
            <Card>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.text }}>{g.name}</Text>
              <Row><Muted>{KIND_LABEL[g.kind]}</Muted>{g.role === 'admin' && <Badge text="admin" />}</Row>
            </Card>
          </Pressable>
        ))}
      <Button title="Crear un grupo" onPress={() => router.push('/crear-grupo')} />
      <Button title="Unirme con un link" variant="secondary" onPress={() => router.push('/unirse')} />
    </Screen>
  );
}
