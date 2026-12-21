// Se abre al entrar con el link de "recuperar contraseña".
import { useState } from 'react';

import { colors } from '@/components/theme';
import { Button, Card, Field, Screen, T } from '@/components/ui';
import { setNewPassword } from '@/lib/db';
import { useSession } from '@/lib/session';

export default function NewPassword() {
  const { doneRecovering } = useSession();
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const save = async () => { await setNewPassword(a); doneRecovering(); };
  return (
    <Screen contentStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <Card strong style={{ borderRadius: 32, padding: 20, gap: 14 }}>
        <T w="display" size={28}>Nueva contraseña</T>
        <T color={colors.soft}>Elegí una para entrar a Road to Prime.</T>
        <Field label="Contraseña nueva" value={a} onChangeText={setA} secureTextEntry autoComplete="new-password" />
        <Field label="Repetila" value={b} onChangeText={setB} secureTextEntry autoComplete="new-password"
          hint={b && a !== b ? 'No coinciden.' : 'Mínimo 6 caracteres.'} />
        <Button title="Guardar contraseña" onPress={save} disabled={a.length < 6 || a !== b} />
      </Card>
    </Screen>
  );
}
