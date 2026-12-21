// Primera vez: la cuenta existe pero falta el perfil.
import { ProfileForm } from '@/components/profile-form';
import { Button, Screen } from '@/components/ui';
import { signOut } from '@/lib/db';

export default function CreateProfile() {
  return (
    <Screen title="Armá tu perfil">
      <ProfileForm submit="Empezar" />
      <Button title="Salir" variant="ghost" onPress={signOut} />
    </Screen>
  );
}
