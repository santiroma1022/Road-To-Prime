// Formulario de perfil, compartido entre "crear perfil" y "editar perfil".
import { useState } from 'react';

import { Button, Card, Field, showError, showInfo } from '@/components/ui';
import { saveProfile } from '@/lib/db';
import { useSession } from '@/lib/session';

export function ProfileForm({ onSaved }: { onSaved?: () => void }) {
  const { session, profile, reloadProfile } = useSession();
  const [name, setName] = useState(profile?.name ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');

  const save = async () => {
    await saveProfile(session!.user.id, name.trim(), bio.trim());
    await reloadProfile();
    if (onSaved) onSaved(); else showInfo('Listo', 'Perfil guardado.');
  };
  return (
    <Card>
      <Field label="Nombre (lo ven tus grupos)" value={name} onChangeText={setName} maxLength={24} />
      <Field label="Tus metas a largo plazo" value={bio} onChangeText={setBio} maxLength={280} multiline
        placeholder="Ej: correr 10 km en abril, bajar a 3 h de celular por día"
        hint="Las ven tus grupos: para motivarte y motivarlos." />
      <Button title="Guardar" disabled={!name.trim()} onPress={() => save().catch(showError)} />
    </Card>
  );
}
