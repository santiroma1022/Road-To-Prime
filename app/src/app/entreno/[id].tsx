// Foto abierta: un entreno a pantalla completa con sus reacciones.
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PhotoPager } from '@/components/photo-pager';
import { Reactions } from '@/components/reactions';
import { colors, glassStrong } from '@/components/theme';
import { Avatar, Blur, Loading, RoundButton, Row, showError, T } from '@/components/ui';
import { getWorkout, signedUrls, type Workout } from '@/lib/db';
import { timeAgo } from '@/lib/dates';
import { useUserId } from '@/lib/session';
import { workoutLine } from '@/lib/progress';

export default function OpenPhoto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const insets = useSafeAreaInsets();
  const [w, setW] = useState<Workout | null>(null);
  const [urls, setUrls] = useState<string[]>([]);

  const load = useCallback(async () => {
    const found = await getWorkout(id);
    if (!found) throw new Error('No encontramos ese entreno.');
    setW(found);
    return found;
  }, [id]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/muro'));
  useFocusEffect(useCallback(() => {
    load().then(async (f) => {
      const signed = await signedUrls(f.media);
      setUrls(f.media.map((p) => signed[p]).filter(Boolean));
    }).catch((e) => { showError(e); router.replace('/muro'); });
  }, [load]));

  if (!w) return <Loading />;
  const name = w.profiles?.name ?? '¿?';
  const who = w.reactions.map((r) => r.profiles?.name).filter(Boolean);
  const rest = who.length - 2;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <PhotoPager uris={urls} counterTop={insets.top + 20} />
      <LinearGradient colors={['rgba(10,23,48,0.5)', 'rgba(10,23,48,0)', 'rgba(10,23,48,0)', 'rgba(10,23,48,0.9)']}
        locations={[0, 0.18, 0.5, 1]} style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]} />
      <View style={{ position: 'absolute', left: 20, top: insets.top + 16 }}><RoundButton icon="close" label="Cerrar" onPress={close} /></View>
      <View style={[s.info, glassStrong, { bottom: insets.bottom + 20 }]}>
        <Blur radius={30} />
        <Row style={{ gap: 10 }}>
          <Avatar person={{ id: w.user_id, name, avatar: w.profiles?.avatar_path }} size={42} ring />
          <View style={{ flex: 1 }}>
            <T w="bold" size={16}>{name}</T>
            <T size={13} color={colors.soft}>{[timeAgo(w.created_at), workoutLine(w)].filter(Boolean).join(' · ')}</T>
          </View>
        </Row>
        {w.note ? <T>{w.note}</T> : null}
        <Reactions w={w} uid={uid} onChange={load} />
        {who.length > 0 && (
          <T size={13} color={colors.muted}>
            {who.length === 1 ? `Reaccionó ${who[0]}` : who.length === 2 ? `Reaccionaron ${who[0]} y ${who[1]}` : `Reaccionaron ${who[0]}, ${who[1]} y ${rest} más`}
          </T>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  info: { position: 'absolute', left: 16, right: 16, maxWidth: 480, alignSelf: 'center', borderRadius: 30, overflow: 'hidden', padding: 18, gap: 12, backgroundColor: 'rgba(16,34,64,0.45)' },
});
