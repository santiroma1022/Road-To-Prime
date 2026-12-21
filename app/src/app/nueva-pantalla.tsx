// Cargar el tiempo en pantalla de un día, con la captura del reporte del celular.
// (Por ahora es manual: leer el tiempo "en vivo" depende de permisos de Apple/Android.)
import { router } from 'expo-router';
import { useState } from 'react';

import { PhotoPicker } from '@/components/photo-picker';
import { colors } from '@/components/theme';
import { Button, Choice, Field, Label, Row, Screen, T } from '@/components/ui';
import { saveScreenTime, type LocalFile } from '@/lib/db';
import { addDays, prettyDay, todayAR } from '@/lib/dates';
import { useUserId } from '@/lib/session';

const lastDays = () => Array.from({ length: 7 }, (_, i) => addDays(todayAR(), -i));

export default function NewScreenTime() {
  const uid = useUserId();
  const [day, setDay] = useState(addDays(todayAR(), -1)); // por defecto ayer: el día ya terminó
  const [hours, setHours] = useState('');
  const [mins, setMins] = useState('');
  const [files, setFiles] = useState<LocalFile[]>([]);

  const save = async () => {
    const total = Number(hours || 0) * 60 + Number(mins || 0);
    if (!Number.isInteger(total) || total < 0) throw new Error('Poné las horas y los minutos en números enteros.');
    if (total > 1440) throw new Error('Un día tiene como mucho 24 horas.');
    await saveScreenTime(uid, day, total, files[0]);
    if (router.canGoBack()) router.back(); else router.replace('/');
  };

  return (
    <Screen title="Tu captura" back
      footer={<Button title="Subir" onPress={save} disabled={files.length === 0 || (hours === '' && mins === '')} />}>
      <T color={colors.soft}>Sacale captura al reporte de Tiempo en pantalla del celu y subila. Es la prueba para tu grupo.</T>
      <PhotoPicker files={files} onChange={setFiles} single label="Captura de Tiempo en pantalla" />
      <Label>¿De qué día?</Label>
      <Choice value={day} onChange={setDay} options={lastDays().map((d) => ({ value: d, label: prettyDay(d) }))} />
      <Row>
        <Field label="Horas" value={hours} onChangeText={setHours} keyboardType="number-pad" maxLength={2} placeholder="0" />
        <Field label="Minutos" value={mins} onChangeText={setMins} keyboardType="number-pad" maxLength={2} placeholder="0" />
      </Row>
      <T size={13} color={colors.muted}>iPhone: Ajustes → Tiempo en pantalla. Android: Ajustes → Bienestar digital.</T>
      <T size={13} color={colors.muted}>Solo lo ven los de tus grupos de menos pantalla. Si ya cargaste ese día, se reemplaza.</T>
    </Screen>
  );
}
