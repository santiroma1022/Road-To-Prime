// Primera vez: la cuenta existe pero falta el perfil (nombre y metas).
import { Button, Muted, Screen, Title } from '@/components/ui';
import { ProfileForm } from '@/components/profile-form';
import { signOut } from '@/lib/db';

export default function CreateProfile() {
  return (
    <Screen>
      <Title>¡Bienvenido!</Title>
      <Muted>Contanos cómo te llamás para que tus amigos te reconozcan.</Muted>
      <ProfileForm />
      <Button title="Salir" variant="secondary" onPress={signOut} />
    </Screen>
  );
}
