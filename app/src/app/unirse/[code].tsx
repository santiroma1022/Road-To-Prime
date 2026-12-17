// Se abre cuando alguien toca un link de invitación (roadtoprime://unirse/<código>).
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Loading, showError } from '@/components/ui';
import { joinGroup } from '@/lib/db';
import { savePendingInvite } from '@/lib/pending-invite';
import { useSession } from '@/lib/session';

export default function JoinFromLink() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { session, profile } = useSession();
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!session || !profile) {
        // Sin sesión: guardamos el código y lo usamos después de entrar.
        await savePendingInvite(code);
        return setTarget('/');
      }
      try { setTarget(`/grupo/${await joinGroup(code)}`); }
      catch (e) { showError(e); setTarget('/'); }
    })();
  }, [code, session, profile]);

  return target ? <Redirect href={target as any} /> : <Loading />;
}
