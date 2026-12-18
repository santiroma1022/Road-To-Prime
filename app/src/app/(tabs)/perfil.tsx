import { View } from 'react-native';

import { ProfileForm } from '@/components/profile-form';
import { Avatar, Button, Muted, Screen, Title } from '@/components/ui';
import { signOut } from '@/lib/db';
import { useSession } from '@/lib/session';

export default function ProfileScreen() {
  const { session, profile } = useSession();
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 8, marginVertical: 8 }}>
        <Avatar id={session!.user.id} name={profile?.name ?? '?'} size={84} />
        <Title>{profile?.name}</Title>
        <Muted small>{session?.user.email}</Muted>
      </View>
      <ProfileForm />
      <Button title="Cerrar sesión" icon="log-out-outline" variant="ghost" onPress={signOut} />
    </Screen>
  );
}
