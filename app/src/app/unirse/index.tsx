// Unirse pegando el link (o el código) que te pasó un amigo.
import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Field, Muted, Screen, showError } from '@/components/ui';
import { joinGroup } from '@/lib/db';
import { extractCode } from '@/lib/pending-invite';

export default function JoinByCode() {
  const [text, setText] = useState('');
  const join = async () => {
    try {
      const gid = await joinGroup(extractCode(text));
      router.dismiss();
      router.push(`/grupo/${gid}`);
    } catch (e) { showError(e); }
  };
  return (
    <Screen>
      <Card>
        <Field label="Link o código de invitación" value={text} onChangeText={setText}
          autoCapitalize="none" autoCorrect={false} placeholder="Pegalo acá" />
        <Muted small>Pedile el link a alguien del grupo: lo encuentra adentro del grupo, en «Invitar».</Muted>
        <Button title="Unirme" icon="enter-outline" onPress={join} disabled={!text.trim()} />
      </Card>
    </Screen>
  );
}
