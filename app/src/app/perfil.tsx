import { router } from 'expo-router';

import { ProfileForm } from '@/components/profile-form';
import { Button, Muted, Screen } from '@/components/ui';
import { signOut } from '@/lib/db';
import { useSession } from '@/lib/session';

export default function ProfileScreen() {
  const { session } = useSession();
  return (
    <Screen>
      <ProfileForm onSaved={() => router.back()} />
      <Muted small>Cuenta: {session?.user.email}</Muted>
      <Button title="Cerrar sesión" variant="danger" onPress={signOut} />
    </Screen>
  );
}
