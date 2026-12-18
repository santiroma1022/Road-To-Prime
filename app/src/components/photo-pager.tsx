// Fotos de una publicación: ocupan todo el ancho y, si hay varias, se pasan deslizando.
import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { colors } from './theme';

export function PhotoPager({ uris, aspect = 4 / 5, contain = false }: { uris: string[]; aspect?: number; contain?: boolean }) {
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const height = width / aspect;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))} scrollEventThrottle={64}>
          {uris.map((u) => (
            <Image key={u} source={{ uri: u }} transition={200}
              style={{ width, height, backgroundColor: colors.border }} contentFit={contain ? 'contain' : 'cover'} />
          ))}
        </ScrollView>
      )}
      {uris.length > 1 && (
        <View style={s.dots}>
          {uris.map((u, i) => <View key={u} style={[s.dot, i === page && s.dotOn]} />)}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  dots: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.55)' },
  dotOn: { backgroundColor: '#fff' },
});
