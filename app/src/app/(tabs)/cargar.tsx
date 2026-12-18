// Pestaña "Cargar": el atajo para registrar lo que hiciste hoy.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, kindStyle, radius, shadow } from '@/components/theme';
import { Muted, Screen, tap } from '@/components/ui';
import { myGroups, type Group, type GroupKind } from '@/lib/db';
import { useUserId } from '@/lib/session';

export default function LoadTab() {
  const uid = useUserId();
  const [groups, setGroups] = useState<Group[]>([]);
  useFocusEffect(useCallback(() => { myGroups(uid).then(setGroups).catch(() => {}); }, [uid]));
  const has = (k: GroupKind) => groups.some((g) => g.kind === k);

  return (
    <Screen>
      <Muted>¿Qué querés cargar?</Muted>
      <Tile kind="entrenamiento" title="Un entreno" text="Con una foto de prueba. Elegís en qué grupos se ve."
        enabled={has('entrenamiento')} onPress={() => router.push('/nuevo-entreno')} />
      <Tile kind="pantalla" title="Tiempo en pantalla" text="El de un día, con la captura del reporte de tu celular."
        enabled={has('pantalla')} onPress={() => router.push('/nueva-pantalla')} />
    </Screen>
  );
}

function Tile({ kind, title, text, enabled, onPress }: {
  kind: GroupKind; title: string; text: string; enabled: boolean; onPress: () => void;
}) {
  const k = kindStyle[kind];
  return (
    <Pressable disabled={!enabled} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [s.tile, !enabled && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.99 }] }]}>
      <View style={[s.icon, { backgroundColor: k.color }]}>
        <Ionicons name={k.icon} size={30} color="#fff" />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.text}>{enabled ? text : `Primero sumate a un grupo de ${k.label}.`}</Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color={colors.faint} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  tile: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#fff', borderRadius: radius.lg, padding: 18, ...shadow },
  icon: { width: 60, height: 60, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: colors.ink },
  text: { fontSize: 14, color: colors.muted, lineHeight: 19 },
});
