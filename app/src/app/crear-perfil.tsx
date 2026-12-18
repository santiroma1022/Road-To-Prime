// Primera vez: la cuenta existe pero falta el perfil (nombre y metas).
import { ProfileForm } from '@/components/profile-form';
import { Button, Muted, Screen, Title } from '@/components/ui';
import { signOut } from '@/lib/db';

export default function CreateProfile() {
  return (
    <Screen>
      <Title>¡Bienvenido! 👋</Title>
      <Muted>Contanos cómo te llamás para que tus amigos te reconozcan, y qué querés lograr.</Muted>
      <ProfileForm />
      <Button title="Salir" variant="ghost" onPress={signOut} />
    </Screen>
  );
}
