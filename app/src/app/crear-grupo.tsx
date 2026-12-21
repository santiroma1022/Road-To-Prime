// Crear un grupo: nombre y tipo. Después pasa directo a invitar.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { blob, colors, glass, kindStyle } from '@/components/theme';
import { Button, Field, Label, Screen, T, tap } from '@/components/ui';
import { createGroup, type GroupKind } from '@/lib/db';
import { useCurrentGroup } from '@/lib/current-group';

const DESCRIPTION: Record<GroupKind, string> = {
  entrenamiento: 'Cada uno propone su meta y sube sus entrenos con foto.',
  pantalla: 'Cada uno se pone un máximo por día y sube la captura del reporte.',
};

export default function CreateGroup() {
  const { select } = useCurrentGroup();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<GroupKind>('entrenamiento');
  const create = async () => {
    const g = await createGroup(name.trim(), kind);
    select(g.id);
    router.dismissTo('/');         // cerramos los formularios…
    router.push(`/grupo/${g.id}`); // …y abrimos el grupo nuevo, para invitar
  };
  return (
    <Screen title="Crear grupo" back footer={<Button title="Crear e invitar" onPress={create} disabled={!name.trim()} />}>
      <Field label="Nombre del grupo" value={name} onChangeText={setName} maxLength={40}
        placeholder={kind === 'entrenamiento' ? 'Ej: Los del Prime' : 'Ej: Desconectados'} />
      <Label style={{ marginTop: 8 }}>¿De qué es el grupo?</Label>
      {(['entrenamiento', 'pantalla'] as GroupKind[]).map((k, i) => (
        <Option key={k} icon={kindStyle[k].icon} shape={i} title={kindStyle[k].label} text={DESCRIPTION[k]} on={kind === k} onPress={() => setKind(k)} />
      ))}
      <Option icon="book" shape={2} title="Estudio" text="Muy pronto." />
      <T size={14} color={colors.soft}>Cada grupo es de un solo tipo y no se cambia después. Podés estar en varios a la vez.</T>
    </Screen>
  );
}

function Option({ icon, shape, title, text, on, onPress }: {
  icon: IconName; shape: number; title: string; text: string; on?: boolean; onPress?: () => void;
}) {
  return (
    <Pressable onPress={() => { tap(); onPress?.(); }} disabled={!onPress} accessibilityRole="radio" accessibilityState={{ checked: !!on, disabled: !onPress }}
      style={[{ minHeight: 92, borderRadius: 26, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
        on ? { backgroundColor: colors.lime } : glass, !onPress && { opacity: 0.55 }]}>
      <View style={[blob(shape), { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.bg : 'rgba(255,255,255,0.14)' }]}>
        <Icon name={icon} size={22} color={on ? colors.lime : colors.ink} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <T w="bold" size={17} color={on ? colors.bg : colors.ink}>{title}</T>
        <T w={on ? 'medium' : 'regular'} size={13} color={on ? colors.bg : colors.muted}>{text}</T>
      </View>
    </Pressable>
  );
}
