// Ajustes: tu perfil, tus grupos y cerrar sesión.
import { router } from 'expo-router';

import { ProfileForm } from '@/components/profile-form';
import { colors } from '@/components/theme';
import { Button, Card, Label, ListItem, Screen, T, showInfo } from '@/components/ui';
import { signOut } from '@/lib/db';
import { useFreshGroup } from '@/lib/current-group';
import { useSession } from '@/lib/session';

export default function Settings() {
  const { session } = useSession();
  const { groups } = useFreshGroup();
  return (
    <Screen title="Ajustes" back>
      <ProfileForm submit="Guardar cambios" onSaved={() => showInfo('Listo', 'Perfil guardado.')} />
      <Label style={{ marginTop: 14 }}>Tus grupos</Label>
      <Card strong style={{ paddingVertical: 0, gap: 0 }}>
        {groups?.map((g, i) => (
          <ListItem key={g.id} first={i === 0} title={g.name} value={`${g.members.length} persona${g.members.length === 1 ? '' : 's'}`}
            onPress={() => router.push(`/grupo/${g.id}`)} />
        ))}
        <ListItem first={!groups?.length} title="Crear o unirme a otro" color={colors.lime} onPress={() => router.push('/unirse')} />
      </Card>
      <Button title="Cerrar sesión" variant="danger" onPress={signOut} style={{ marginTop: 8 }} />
      <T size={13} color={colors.muted} center>Entraste como {session?.user.email}</T>
    </Screen>
  );
}
