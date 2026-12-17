import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Choice, Field, Muted, Screen, showError } from '@/components/ui';
import { createGroup, type GroupKind } from '@/lib/db';

export default function CreateGroup() {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<GroupKind>('entrenamiento');

  const create = async () => {
    try {
      const g = await createGroup(name.trim(), kind);
      router.dismiss();               // cerramos este formulario…
      router.push(`/grupo/${g.id}`);  // …y abrimos el grupo nuevo
    } catch (e) { showError(e); }
  };
  return (
    <Screen>
      <Card>
        <Field label="Nombre del grupo" value={name} onChangeText={setName} maxLength={40} placeholder="Ej: Los del gym" />
        <Muted small>Tipo de grupo (no se puede cambiar después)</Muted>
        <Choice value={kind} onChange={setKind} options={[
          { value: 'entrenamiento', label: '🏋️ Entrenamiento' },
          { value: 'pantalla', label: '📵 Menos pantalla' },
        ]} />
        <Muted small>{kind === 'entrenamiento'
          ? 'Cada uno carga sus entrenos con una foto de prueba y se ven entre todos.'
          : 'Cada uno carga su tiempo en pantalla del día con una captura del reporte.'}</Muted>
        <Button title="Crear grupo" onPress={create} disabled={!name.trim()} />
      </Card>
    </Screen>
  );
}
