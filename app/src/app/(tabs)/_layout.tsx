// Las 4 pestañas y la barra flotante de vidrio.
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { blob, colors, glassStrong, shadow } from '@/components/theme';
import { Blur, tap } from '@/components/ui';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Inicio', icon: 'home' },
  tabla: { label: 'Tabla', icon: 'chart' },
  muro: { label: 'Muro', icon: 'photo' },
  progreso: { label: 'Progreso', icon: 'user' },
};

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.wrap, { bottom: Math.max(insets.bottom, 16) + 4 }]}>
      <View style={[s.bar, glassStrong, shadow]} accessibilityRole="tablist">
        <Blur radius={34} />
        {state.routes.map((route, i) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const on = state.index === i;
          return (
            <Pressable key={route.key} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{ selected: on }}
              onPress={() => {
                tap();
                const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!on && !e.defaultPrevented) navigateToTab(route.key);
              }}
              style={[s.tab, blob(i + 1), on && { backgroundColor: colors.lime }]}>
              <Icon name={tab.icon} size={22} color={on ? colors.bg : colors.soft} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
      {Object.entries(TABS).map(([name, t]) => <Tabs.Screen key={name} name={name} options={{ title: t.label }} />)}
    </Tabs>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 20, alignItems: 'center', pointerEvents: 'box-none' },
  bar: { height: 68, width: '100%', maxWidth: 440, borderRadius: 34, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 10 },
  tab: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
