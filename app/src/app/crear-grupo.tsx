import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, kindStyle, radius } from '@/components/theme';
import { Button, Card, Field, Muted, Screen, Section, showError, tap } from '@/components/ui';
import { createGroup, type GroupKind } from '@/lib/db';

const DESCRIPTION: Record<GroupKind, string> = {
  entrenamiento: 'Cada uno carga sus entrenos con una foto de prueba y se los ven entre todos.',
  pantalla: 'Cada uno carga su tiempo en pantalla del día con la captura del reporte.',
};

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
      <Section>Tipo de grupo</Section>
      {(['entrenamiento', 'pantalla'] as GroupKind[]).map((k) => {
        const ks = kindStyle[k];
        const on = kind === k;
        return (
          <Pressable key={k} onPress={() => { tap(); setKind(k); }}
            style={[s.option, on && { borderColor: ks.color, backgroundColor: ks.soft }]}>
            <View style={[s.icon, { backgroundColor: on ? ks.color : ks.soft }]}>
              <Ionicons name={ks.icon} size={24} color={on ? '#fff' : ks.color} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.title}>{ks.label}</Text>
              <Text style={s.text}>{DESCRIPTION[k]}</Text>
            </View>
            <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? ks.color : colors.faint} />
          </Pressable>
        );
      })}
      <Muted small>El tipo no se puede cambiar después.</Muted>
      <Section>Nombre</Section>
      <Card>
        <Field label="Nombre del grupo" value={name} onChangeText={setName} maxLength={40}
          placeholder={kind === 'entrenamiento' ? 'Ej: Los del gym' : 'Ej: Menos scroll'} />
      </Card>
      <Button title="Crear grupo" icon="add" color={kindStyle[kind].color} onPress={create} disabled={!name.trim()} />
    </Screen>
  );
}

const s = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.border, backgroundColor: '#fff' },
  icon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: colors.ink },
  text: { fontSize: 13, color: colors.muted, lineHeight: 18 },
});
