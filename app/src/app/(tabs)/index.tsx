// Inicio: tus grupos y qué pasó en cada uno esta semana.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, kindStyle, radius, shadow } from '@/components/theme';
import { AvatarStack, Badge, Button, EmptyState, Muted, Row, Screen, Section, Title, showError, tap } from '@/components/ui';
import { groupsOverview, joinGroup, type GroupOverview } from '@/lib/db';
import { weekLabel } from '@/lib/dates';
import { takePendingInvite } from '@/lib/pending-invite';
import { useSession, useUserId } from '@/lib/session';

export default function Home() {
  const uid = useUserId();
  const { profile } = useSession();
  const insets = useSafeAreaInsets();
  const [groups, setGroups] = useState<GroupOverview[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      // ¿Venía de un link de invitación antes de iniciar sesión? Lo usamos ahora.
      const pending = await takePendingInvite();
      if (pending) {
        const gid = await joinGroup(pending).catch((e) => { showError(e); return null; });
        if (gid) return router.push(`/grupo/${gid}`);
      }
      setGroups(await groupsOverview(uid));
    } catch (e) { showError(e); }
  }, [uid]);

  // useFocusEffect: recarga cada vez que volvés a esta pantalla.
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const firstName = profile?.name.split(' ')[0] ?? '';
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <Screen refresh={<RefreshControl refreshing={refreshing} onRefresh={async () => {
        setRefreshing(true); await load(); setRefreshing(false);
      }} />}>
        <View style={{ gap: 2, marginTop: 8 }}>
          <Title>Hola, {firstName} 👋</Title>
          <Muted>Semana del {weekLabel()}</Muted>
        </View>

        <Section>Tus grupos</Section>
        {groups === null ? <Muted>Cargando…</Muted>
          : groups.length === 0 ? (
            <EmptyState icon="people" title="Todavía no tenés grupos"
              text="Creá uno y mandale el link a tus amigos, o unite con el link que te pasaron." />
          ) : groups.map((g) => <GroupCard key={g.id} g={g} />)}

        <Row style={{ flexWrap: 'nowrap', marginTop: 4 }}>
          <View style={{ flex: 1 }}><Button title="Crear grupo" icon="add" onPress={() => router.push('/crear-grupo')} /></View>
          <View style={{ flex: 1 }}><Button title="Unirme" icon="link" variant="secondary" onPress={() => router.push('/unirse')} /></View>
        </Row>
      </Screen>
    </View>
  );
}

function GroupCard({ g }: { g: GroupOverview }) {
  const k = kindStyle[g.kind];
  const activity = g.kind === 'entrenamiento'
    ? `${g.weekCount} entreno${g.weekCount === 1 ? '' : 's'}`
    : `${g.weekCount} día${g.weekCount === 1 ? '' : 's'} cargado${g.weekCount === 1 ? '' : 's'}`;
  return (
    <Pressable onPress={() => { tap(); router.push(`/grupo/${g.id}`); }}
      style={({ pressed }) => [s.card, pressed && { transform: [{ scale: 0.99 }], opacity: 0.95 }]}>
      <View style={[s.icon, { backgroundColor: k.soft }]}>
        <Ionicons name={k.icon} size={24} color={k.color} />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Row style={{ flexWrap: 'nowrap' }}>
          <Text style={s.name} numberOfLines={1}>{g.name}</Text>
          {g.role === 'admin' && <Badge text="admin" />}
        </Row>
        <Text style={[s.kind, { color: k.color }]}>{k.label}</Text>
        <Row style={{ flexWrap: 'nowrap' }}>
          <AvatarStack people={g.members} size={24} max={4} />
          <Text style={s.activity} numberOfLines={1}>{activity}</Text>
        </Row>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.faint} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: radius.lg, padding: 16, ...shadow },
  icon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, fontWeight: '800', color: colors.ink, flexShrink: 1 },
  kind: { fontSize: 13, fontWeight: '700' },
  activity: { fontSize: 12, color: colors.muted, fontWeight: '600', flexShrink: 1 },
});
