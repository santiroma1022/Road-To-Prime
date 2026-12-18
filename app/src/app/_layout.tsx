// Esqueleto de navegación. Stack = pantallas apiladas (entrás a una y volvés con "atrás").
// Stack.Protected decide qué pantallas existen según si hay sesión y perfil:
// si no entraste, la única pantalla posible es el login.
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/components/theme';
import { Loading } from '@/components/ui';
import { SessionProvider, useSession } from '@/lib/session';

function RootStack() {
  const { loading, session, profile } = useSession();
  if (loading) return <Loading />;
  const signedIn = !!session;
  const ready = signedIn && !!profile;

  return (
    <Stack screenOptions={{
      headerTintColor: colors.brand, headerTitleStyle: { color: colors.ink, fontWeight: '800' },
      headerStyle: { backgroundColor: colors.bg }, headerShadowVisible: false,
      contentStyle: { backgroundColor: colors.bg }, headerBackTitle: 'Atrás',
    }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !profile}>
        <Stack.Screen name="crear-perfil" options={{ title: 'Tu perfil', headerBackVisible: false }} />
      </Stack.Protected>
      <Stack.Protected guard={ready}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Inicio' }} />
        <Stack.Screen name="crear-grupo" options={{ title: 'Nuevo grupo', presentation: 'modal' }} />
        <Stack.Screen name="unirse/index" options={{ title: 'Unirme a un grupo', presentation: 'modal' }} />
        <Stack.Screen name="grupo/[id]/index" options={{ headerShown: false, title: 'Grupo' }} />
        <Stack.Screen name="grupo/[id]/meta" options={{ title: 'Mi meta', presentation: 'modal' }} />
        <Stack.Screen name="nuevo-entreno" options={{ title: 'Cargar entreno', presentation: 'modal' }} />
        <Stack.Screen name="nueva-pantalla" options={{ title: 'Tiempo en pantalla', presentation: 'modal' }} />
      </Stack.Protected>
      {/* El link de invitación se puede abrir con o sin sesión. */}
      <Stack.Screen name="unirse/[code]" options={{ title: 'Invitación' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <RootStack />
    </SessionProvider>
  );
}
