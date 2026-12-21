// Esqueleto de navegación. Stack = pantallas apiladas (entrás a una y volvés con "atrás").
// Stack.Protected decide qué pantallas existen según si hay sesión y perfil:
// si no entraste, solo se puede entrar o recuperar la contraseña.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { InterTight_800ExtraBold } from '@expo-google-fonts/inter-tight/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/components/theme';
import { Loading } from '@/components/ui';
import { CurrentGroupProvider } from '@/lib/current-group';
import { SessionProvider, useSession } from '@/lib/session';

function RootStack() {
  const { loading, session, profile, recovering } = useSession();
  const [fontsLoaded, fontsError] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, InterTight_800ExtraBold,
  });
  if (loading || !(fontsLoaded || fontsError)) return <Loading />;
  const signedIn = !!session;
  const newPassword = signedIn && recovering;
  const ready = signedIn && !newPassword && !!profile;

  return (
    <CurrentGroupProvider>
      {/* Cada pantalla dibuja su propio encabezado (ver Screen en components/ui.tsx). */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" options={{ title: 'Entrar' }} />
          <Stack.Screen name="recuperar" options={{ title: 'Recuperar contraseña' }} />
        </Stack.Protected>
        <Stack.Protected guard={newPassword}>
          <Stack.Screen name="nueva-clave" options={{ title: 'Nueva contraseña' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !newPassword && !profile}>
          <Stack.Screen name="crear-perfil" options={{ title: 'Armá tu perfil' }} />
        </Stack.Protected>
        <Stack.Protected guard={ready}>
          <Stack.Screen name="(tabs)" options={{ title: 'Road To Prime' }} />
          <Stack.Screen name="crear-grupo" options={{ title: 'Crear grupo' }} />
          <Stack.Screen name="unirse/index" options={{ title: 'Tu grupo' }} />
          <Stack.Screen name="grupo/[id]/index" options={{ title: 'Grupo' }} />
          <Stack.Screen name="grupo/[id]/meta" options={{ title: 'Tu semana' }} />
          <Stack.Screen name="grupo/[id]/resumen" options={{ title: 'Resumen' }} />
          <Stack.Screen name="nuevo-entreno" options={{ title: 'Check-in' }} />
          <Stack.Screen name="nueva-pantalla" options={{ title: 'Captura' }} />
          <Stack.Screen name="entreno/[id]" options={{ title: 'Entreno', animation: 'fade' }} />
          <Stack.Screen name="meta-cumplida" options={{ title: 'Meta cumplida', animation: 'fade' }} />
          <Stack.Screen name="avisos" options={{ title: 'Avisos' }} />
          <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
        </Stack.Protected>
        {/* El link de invitación se puede abrir con o sin sesión. */}
        <Stack.Screen name="unirse/[code]" options={{ title: 'Invitación' }} />
      </Stack>
    </CurrentGroupProvider>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="light" />
      <RootStack />
    </SessionProvider>
  );
}
