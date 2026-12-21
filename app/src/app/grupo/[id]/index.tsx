// Un grupo por dentro: invitar, ver quiénes están y salir.
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Share, View } from 'react-native';

import { colors, kindStyle } from '@/components/theme';
import { Avatar, Button, Card, Label, Loading, Row, Screen, T, confirmAsk, showError, showInfo } from '@/components/ui';
import { getGroup, groupMembers, leaveGroup, type Group, type Member } from '@/lib/db';
import { useUserId } from '@/lib/session';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<Member[]>([]);

  const load = useCallback(async () => {
    try {
      const [g, m] = await Promise.all([getGroup(id), groupMembers(id)]);
      if (!g) { showError('No encontramos ese grupo (o ya no sos miembro).'); return router.replace('/'); }
      setGroup(g); setMembers(m);
    } catch (e) { showError(e); }
  }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  if (!group) return <Loading />;

  // En la web el link es la dirección de la página (https://...); en Expo Go empieza con exp://
  const link = Linking.createURL(`unirse/${group.invite_code}`);
  const share = async () => {
    const message = `Sumate a "${group.name}" en Road To Prime: ${link}\n(o pegá este código en "Unirme": ${group.invite_code})`;
    if (Platform.OS === 'web' && !navigator.share) {
      await Clipboard.setStringAsync(message);
      return showInfo('Invitación copiada', 'Pegala en WhatsApp o donde quieras.');
    }
    try { await Share.share({ message }); } catch { /* cerraste el menú de compartir */ }
  };
  const copy = async () => {
    await Clipboard.setStringAsync(group.invite_code);
    showInfo('Código copiado', 'Se pega en «Unirme a un grupo».');
  };
  const leave = async () => {
    if (!(await confirmAsk(`¿Salir de ${group.name}?`))) return;
    await leaveGroup(id, uid);
    router.dismissTo('/');
  };

  return (
    <Screen title="Invitar" back onRefresh={load} sub="Pasales el link para que se sumen a tu grupo.">
      <Card strong style={{ borderRadius: 32, minHeight: 170, marginVertical: 10, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-2deg' }] }}>
        <T w="display" size={34} color={colors.lime} center>{group.name}</T>
        <Label>{kindStyle[group.kind].label}</Label>
        <T size={13} color={colors.muted} center numberOfLines={1} selectable>Código: {group.invite_code}</T>
      </Card>
      <Row>
        <Button title="Copiar código" variant="secondary" onPress={copy} style={{ flex: 1 }} />
        <Button title="Compartir link" variant="lime" onPress={share} style={{ flex: 1 }} />
      </Row>
      <Label style={{ marginTop: 10 }}>{members.length} en el grupo</Label>
      <Card style={{ paddingVertical: 4, gap: 0 }}>
        {members.map((m, i) => (
          <Row key={m.user_id} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
            <Avatar person={{ id: m.user_id, name: m.profiles?.name ?? '?', avatar: m.profiles?.avatar_path }} />
            <View style={{ flex: 1, gap: 2 }}>
              <T w="bold">{m.profiles?.name ?? '¿?'}{m.user_id === uid ? ' (vos)' : ''}{m.role === 'admin' ? <T size={13} color={colors.lime}>  admin</T> : null}</T>
              <T size={13} color={colors.muted}>{m.profiles?.bio || 'Sin metas a largo plazo todavía.'}</T>
            </View>
          </Row>
        ))}
      </Card>
      <Button title="Salir del grupo" variant="danger" onPress={leave} />
    </Screen>
  );
}
