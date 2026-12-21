// Elegir fotos de prueba: de la galería o sacando una con la cámara.
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import type { LocalFile } from '@/lib/db';
import { Icon, type IconName } from './icon';
import { blob, colors, glass, shadow } from './theme';
import { RoundButton, T, Wrap, showError, tap } from './ui';

const toFile = (a: ImagePicker.ImagePickerAsset): LocalFile => ({ uri: a.uri, mimeType: a.mimeType, fileName: a.fileName });
// quality 0.7: comprime un poco para que suba rápido y ocupe menos espacio.
export async function pickPhotos(multiple: boolean): Promise<LocalFile[]> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: multiple, quality: 0.7 });
  return res.canceled ? [] : res.assets.map(toFile);
}

const TILT = ['-4deg', '4deg', '-2deg', '3deg'];
// "single": una sola imagen grande y sin cámara (para la captura de tiempo en pantalla).
export function PhotoPicker({ files, onChange, single, label = 'Sumar' }: {
  files: LocalFile[]; onChange: (f: LocalFile[]) => void; single?: boolean; label?: string;
}) {
  const max = single ? 1 : 4;
  const fromLibrary = async () => {
    tap();
    const picked = await pickPhotos(!single);
    if (picked.length) onChange([...files, ...picked].slice(0, max));
  };
  const fromCamera = async () => {
    tap();
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return showError('Necesitamos permiso para usar la cámara.');
    const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!res.canceled) onChange([...files, ...res.assets.map(toFile)].slice(0, max));
  };
  const size = (i: number) => (single ? s.single : i === 0 ? s.cover : s.tile);
  return (
    <Wrap style={{ gap: 14, justifyContent: single ? 'center' : 'flex-start', paddingVertical: 8 }}>
      {files.map((f, i) => (
        <View key={f.uri + i} style={[size(i), shadow, { overflow: 'hidden', transform: [{ rotate: single ? '-2deg' : TILT[i % 4] }] }]}>
          <Image source={{ uri: f.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <View style={s.remove}>
            <RoundButton icon="close" label={`Quitar foto ${i + 1}`} size={30} onPress={() => onChange(files.filter((_, j) => j !== i))} />
          </View>
          {!single && i === 0 && files.length > 1 && <View style={[s.tag, glass]}><T w="bold" size={12}>Portada</T></View>}
        </View>
      ))}
      {files.length < max && (
        <>
          <Add icon="plus" text={files.length ? 'Sumar' : label} style={files.length ? s.tile : size(0)} onPress={() => fromLibrary().catch(showError)} />
          {!single && Platform.OS !== 'web' && <Add icon="camera" text="Cámara" style={s.tile} onPress={() => fromCamera().catch(showError)} />}
        </>
      )}
    </Wrap>
  );
}

function Add({ icon, text, style, onPress }: { icon: IconName; text: string; style: object; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [style, glass, s.add, pressed && { opacity: 0.75 }]}>
      <View style={[blob(0), s.addIcon]}><Icon name={icon} size={20} color={colors.bg} stroke={2.6} /></View>
      <T w="bold" size={14} center>{text}</T>
    </Pressable>
  );
}

const s = StyleSheet.create({
  cover: { width: 136, height: 176, borderRadius: 30, backgroundColor: colors.photo },
  tile: { width: 92, height: 144, borderRadius: 26, backgroundColor: colors.photo },
  single: { width: 240, height: 320, borderRadius: 30, backgroundColor: colors.photo },
  add: { borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
  addIcon: { width: 40, height: 40, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  remove: { position: 'absolute', right: 8, top: 8, borderRadius: 15, backgroundColor: 'rgba(10,23,48,0.55)' },
  tag: { position: 'absolute', left: 10, bottom: 10, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: 'rgba(16,34,64,0.55)' },
});
