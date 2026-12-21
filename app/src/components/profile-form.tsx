// Foto, apodo y metas a largo plazo. Lo comparten "Armá tu perfil" y "Ajustes".
import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Button, Field, Row, T, tap } from '@/components/ui';
import { saveAvatar, saveProfile, type LocalFile } from '@/lib/db';
import { useSession } from '@/lib/session';
import { Icon } from './icon';
import { pickPhotos } from './photo-picker';
import { blob, colors } from './theme';

export function ProfileForm({ submit, onSaved }: { submit: string; onSaved?: () => void }) {
  const { session, profile, reloadProfile } = useSession();
  const uid = session!.user.id;
  const [name, setName] = useState(profile?.name ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [photo, setPhoto] = useState<LocalFile | null>(null);

  const pick = async () => { tap(); const [f] = await pickPhotos(false); if (f) setPhoto(f); };
  const save = async () => {
    await saveProfile(uid, name.trim(), bio.trim()); // primero el perfil: la foto se guarda en esa fila
    if (photo) await saveAvatar(uid, photo);
    onSaved?.();
    await reloadProfile();
  };
  return (
    <>
      <Row style={{ gap: 16, marginVertical: 4 }}>
        <Pressable onPress={pick} accessibilityRole="button" accessibilityLabel="Elegir foto de perfil">
          {photo
            ? <View style={[blob(0), s.photo]}><Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" /></View>
            : <Avatar person={{ id: uid, name: name || '?', avatar: profile?.avatar_path }} size={96} ring shape={0} />}
          <View style={[blob(0), s.plus]}><Icon name="plus" size={18} color={colors.bg} stroke={3} /></View>
        </Pressable>
        <T size={14} color={colors.soft} style={{ flex: 1 }}>Tu foto y tu apodo es lo que ven tus amigos en la tabla y el muro.</T>
      </Row>
      <Field label="Apodo" value={name} onChangeText={setName} maxLength={24} placeholder="¿Cómo te dicen?" />
      <Field label="Tus metas a largo plazo (opcional)" value={bio} onChangeText={setBio} maxLength={280} multiline
        placeholder="Ej: correr 10 km en abril, bajar a 3 h de celular por día" hint="Las ven tus grupos." />
      <Button title={submit} disabled={!name.trim()} onPress={save} />
    </>
  );
}

const s = StyleSheet.create({
  photo: { width: 96, height: 96, overflow: 'hidden', borderWidth: 3, borderColor: colors.lime },
  plus: { position: 'absolute', right: -2, bottom: -2, width: 32, height: 32, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
});
