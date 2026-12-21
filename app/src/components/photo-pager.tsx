// Fotos de una publicación: ocupan todo el espacio y, si hay varias, se pasan deslizando.
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { colors, glass } from './theme';
import { T } from './ui';

export function PhotoPager({ uris, onPress, contain, counterTop = 16 }: {
  uris: string[]; onPress?: () => void; contain?: boolean; counterTop?: number;
}) {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [page, setPage] = useState(0);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.photo }]} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {width > 0 && (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEnabled={uris.length > 1}
          onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))} scrollEventThrottle={64}>
          {uris.map((u, i) => (
            <Pressable key={u} onPress={onPress} disabled={!onPress} accessibilityLabel={`Foto ${i + 1} de ${uris.length}`}>
              <Image source={{ uri: u }} transition={200} style={{ width, height }} contentFit={contain ? 'contain' : 'cover'} />
            </Pressable>
          ))}
        </ScrollView>
      )}
      {uris.length > 1 && (
        <View style={[s.count, glass, { top: counterTop }]}><T w="bold" size={13}>{page + 1}/{uris.length}</T></View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  count: { position: 'absolute', right: 16, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: 'rgba(16,34,64,0.55)' },
});
