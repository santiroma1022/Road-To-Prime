// Cargar el tiempo en pantalla de un día, con la captura del reporte del celular.
// (Por ahora es manual: leer el tiempo "en vivo" depende de permisos de Apple/Android.)
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { PhotoPicker } from '@/components/photo-picker';
import { colors } from '@/components/theme';
import { Button, Card, Choice, Field, Muted, Row, Screen, Section, showError } from '@/components/ui';
import { saveScreenTime, type LocalFile } from '@/lib/db';
import { addDays, fmtMinutes, prettyDay, todayAR } from '@/lib/dates';
import { useUserId } from '@/lib/session';

const lastDays = () => Array.from({ length: 7 }, (_, i) => addDays(todayAR(), -i));

export default function NewScreenTime() {
  const uid = useUserId();
  const [day, setDay] = useState(addDays(todayAR(), -1)); // por defecto ayer: el día ya terminó
  const [hours, setHours] = useState('');
  const [mins, setMins] = useState('');
  const [files, setFiles] = useState<LocalFile[]>([]);

  const total = (Number(hours) || 0) * 60 + (Number(mins) || 0);
  const save = async () => {
    try {
      if (total > 1440) throw new Error('Un día tiene como mucho 24 horas.');
      await saveScreenTime(uid, day, total, files[0]);
      router.back();
    } catch (e) { showError(e); }
  };

  return (
    <Screen>
      <Section>¿Qué día?</Section>
      <Choice value={day} onChange={setDay} color={colors.screen}
        options={lastDays().map((d) => ({ value: d, label: prettyDay(d) }))} />

      <Section>¿Cuánto tiempo?</Section>
      <Card>
        <Row style={{ flexWrap: 'nowrap' }}>
          <Field label="Horas" value={hours} onChangeText={setHours} keyboardType="number-pad" placeholder="0" />
          <Field label="Minutos" value={mins} onChangeText={setMins} keyboardType="number-pad" placeholder="0" />
        </Row>
        {total > 0 && (
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 34, fontWeight: '800', color: colors.screen }}>{fmtMinutes(total)}</Text>
          </View>
        )}
      </Card>

      <Section>Captura del reporte</Section>
      <PhotoPicker files={files} onChange={setFiles} multiple={false} camera={false} color={colors.screen} label="Elegir captura" />
      <Muted small>iPhone: Ajustes → Tiempo en pantalla. Android: Ajustes → Bienestar digital. Sacá una captura y elegila acá.</Muted>
      <Muted small>Se ve en todos tus grupos de Menos pantalla. Si ya cargaste ese día, se reemplaza.</Muted>

      <Button title="Guardar" icon="checkmark" color={colors.screen} onPress={save}
        disabled={files.length === 0 || (hours === '' && mins === '')} />
    </Screen>
  );
}
