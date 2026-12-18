// Pestañas de abajo: lo principal de la app siempre a un toque.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/components/theme';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: colors.brand,
      tabBarInactiveTintColor: colors.faint,
      tabBarStyle: { backgroundColor: '#fff', borderTopColor: colors.border, height: 68 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 10 },
      tabBarLabelStyle: { fontWeight: '700', fontSize: 11, height: 18, overflow: 'visible' },
      headerShadowVisible: false,
      headerStyle: { backgroundColor: colors.bg },
      headerTitleStyle: { fontWeight: '800', color: colors.ink },
      sceneStyle: { backgroundColor: colors.bg },
    }}>
      <Tabs.Screen name="index" options={{
        title: 'Grupos', headerShown: false,
        tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'people' : 'people-outline'} size={24} color={color as string} />,
      }} />
      <Tabs.Screen name="cargar" options={{
        title: 'Cargar',
        tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'add-circle' : 'add-circle-outline'} size={28} color={color as string} />,
      }} />
      <Tabs.Screen name="perfil" options={{
        title: 'Perfil',
        tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'person' : 'person-outline'} size={24} color={color as string} />,
      }} />
    </Tabs>
  );
}
