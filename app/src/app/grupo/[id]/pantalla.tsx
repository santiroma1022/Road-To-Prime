// Cargar el tiempo en pantalla de un día, con la captura del reporte del celular.
// (Por ahora es manual: leer el tiempo "en vivo" depende de permisos de Apple/Android.)
import { router } from 'expo-router';
import { useState } from 'react';

import { PhotoPicker } from '@/components/photo-picker';
import { Button, Card, Choice, Field, Muted, Row, Screen, showError } from '@/components/ui';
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
      <Card>
        <Muted small>Día</Muted>
        <Choice value={day} onChange={setDay} options={lastDays().map((d) => ({ value: d, label: prettyDay(d) }))} />
        <Row>
          <Field label="Horas" value={hours} onChangeText={setHours} keyboardType="number-pad" placeholder="0" />
          <Field label="Minutos" value={mins} onChangeText={setMins} keyboardType="number-pad" placeholder="0" />
        </Row>
      </Card>
      <Card>
        <Muted small>Captura del reporte de tiempo en pantalla (obligatoria)</Muted>
        <PhotoPicker files={files} onChange={setFiles} multiple={false} camera={false} />
        <Muted small>En iPhone: Ajustes → Tiempo en pantalla. En Android: Ajustes → Bienestar digital. Sacá una captura y elegila acá.</Muted>
      </Card>
      <Muted small>Se ve en todos tus grupos de Menos pantalla. Si ya cargaste ese día, se reemplaza.</Muted>
      <Button title="Guardar" onPress={save} disabled={files.length === 0 || (hours === '' && mins === '')} />
    </Screen>
  );
}
