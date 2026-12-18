// Elegir fotos de prueba: de la galería o sacando una con la cámara.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import type { LocalFile } from '@/lib/db';
import { colors, radius } from './theme';
import { showError, tap } from './ui';

export function PhotoPicker({ files, onChange, multiple = true, camera = true, color = colors.brand, label = 'Agregar foto' }: {
  files: LocalFile[]; onChange: (f: LocalFile[]) => void; multiple?: boolean; camera?: boolean;
  color?: string; label?: string;
}) {
  const max = multiple ? 4 : 1;
  const add = (res: ImagePicker.ImagePickerResult) => {
    if (res.canceled) return;
    const picked = res.assets.map((a) => ({ uri: a.uri, mimeType: a.mimeType, fileName: a.fileName }));
    onChange(multiple ? [...files, ...picked].slice(0, max) : picked.slice(0, 1));
  };
  const fromLibrary = async () => {
    tap();
    // quality 0.7: comprime un poco para que suba rápido y ocupe menos espacio.
    add(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: multiple, quality: 0.7 }));
  };
  const fromCamera = async () => {
    tap();
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return showError('Necesitamos permiso para usar la cámara.');
    add(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 }));
  };
  const showCamera = camera && Platform.OS !== 'web';
  return (
    <View style={s.wrap}>
      {files.map((f, i) => (
        <View key={f.uri + i}>
          <Image source={{ uri: f.uri }} style={s.tile} contentFit="cover" />
          <Pressable onPress={() => onChange(files.filter((_, j) => j !== i))} style={s.remove} hitSlop={8}>
            <Ionicons name="close" size={14} color="#fff" />
          </Pressable>
        </View>
      ))}
      {files.length < max && (
        <>
          <Pressable onPress={fromLibrary} style={[s.tile, s.add, { borderColor: color }]}>
            <Ionicons name="images-outline" size={26} color={color} />
            <Text style={[s.addText, { color }]}>{files.length ? 'Otra' : label}</Text>
          </Pressable>
          {showCamera && (
            <Pressable onPress={fromCamera} style={[s.tile, s.add, { borderColor: color }]}>
              <Ionicons name="camera-outline" size={26} color={color} />
              <Text style={[s.addText, { color }]}>Cámara</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: 96, height: 96, borderRadius: radius.md, backgroundColor: colors.border },
  add: { borderWidth: 2, borderStyle: 'dashed', backgroundColor: '#FAF9F7', alignItems: 'center', justifyContent: 'center', gap: 4 },
  addText: { fontSize: 12, fontWeight: '800' },
  remove: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
});
