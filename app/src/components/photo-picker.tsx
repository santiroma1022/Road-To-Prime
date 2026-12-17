// Elegir fotos de prueba: de la galería o sacando una con la cámara.
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import type { LocalFile } from '@/lib/db';
import { Button, Row, colors, showError } from './ui';

export function PhotoPicker({ files, onChange, multiple = true, camera = true }: {
  files: LocalFile[]; onChange: (f: LocalFile[]) => void; multiple?: boolean; camera?: boolean;
}) {
  const add = (res: ImagePicker.ImagePickerResult) => {
    if (res.canceled) return;
    const picked = res.assets.map((a) => ({ uri: a.uri, mimeType: a.mimeType, fileName: a.fileName }));
    onChange(multiple ? [...files, ...picked].slice(0, 4) : picked.slice(0, 1));
  };
  const fromLibrary = async () => {
    // quality 0.7: comprime un poco para que suba rápido y ocupe menos espacio.
    add(await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsMultipleSelection: multiple, quality: 0.7,
    }));
  };
  const fromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return showError('Necesitamos permiso para usar la cámara.');
    add(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 }));
  };
  return (
    <View style={{ gap: 8 }}>
      <Row>
        <Button title="Elegir de la galería" variant="secondary" onPress={fromLibrary} />
        {camera && Platform.OS !== 'web' && <Button title="Sacar foto" variant="secondary" onPress={fromCamera} />}
      </Row>
      {files.length > 0 && (
        <Row>
          {files.map((f, i) => (
            <Pressable key={f.uri + i} onPress={() => onChange(files.filter((_, j) => j !== i))}>
              <Image source={{ uri: f.uri }} style={s.thumb} contentFit="cover" />
              <Text style={s.remove}>✕</Text>
            </Pressable>
          ))}
        </Row>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  thumb: { width: 72, height: 72, borderRadius: 8, backgroundColor: colors.border },
  remove: { position: 'absolute', top: 2, right: 6, color: '#fff', fontWeight: '800', textShadowColor: '#000', textShadowRadius: 3 },
});
