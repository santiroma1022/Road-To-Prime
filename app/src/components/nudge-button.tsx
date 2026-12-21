// "Dar aliento" / "Avisarle": le manda un empujón a alguien del grupo (tabla nudges).
import { useState } from 'react';

import { sendNudge, type NudgeKind } from '@/lib/db';
import { Chip, showError } from './ui';

export function NudgeButton({ groupId, to, kind, text }: { groupId: string; to: string; kind: NudgeKind; text: string }) {
  const [state, setState] = useState<'listo' | 'mandando' | 'mandado'>('listo');
  const send = async () => {
    setState('mandando');
    try { await sendNudge(groupId, to, kind); setState('mandado'); }
    catch (e) { setState('listo'); showError(e); }
  };
  return <Chip small text={state === 'mandado' ? 'Enviado' : text} on={state === 'mandado'} disabled={state !== 'listo'} onPress={send} />;
}
