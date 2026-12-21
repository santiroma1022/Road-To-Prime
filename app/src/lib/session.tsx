// Guarda quién está conectado y su perfil, y lo comparte con todas las pantallas.
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { Platform } from 'react-native';

import { getProfile, type Profile } from './db';
import { supabase } from './supabase';

// ¿Se abrió la web desde el link de "recuperar contraseña"? (hay que mirarlo antes de que Supabase limpie la dirección)
const openedFromReset = Platform.OS === 'web' && typeof window !== 'undefined' && window.location.hash.includes('type=recovery');

type SessionState = {
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  reloadProfile: () => Promise<void>;
  recovering: boolean; // entró con el link del mail y falta que elija la contraseña nueva
  doneRecovering: () => void;
};

const SessionContext = createContext<SessionState>({
  loading: true, session: null, profile: null, reloadProfile: async () => {},
  recovering: false, doneRecovering: () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(openedFromReset);

  const loadProfile = useCallback(async (s: Session | null) => {
    setProfile(s ? await getProfile(s.user.id).catch(() => null) : null);
  }, []);

  useEffect(() => {
    // 1) Al abrir la app: ¿había una sesión guardada?
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadProfile(data.session);
      setLoading(false);
    });
    // 2) Cada vez que alguien entra o sale, actualizamos.
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY' || event === 'SIGNED_OUT') {
        // setTimeout: Supabase recomienda no llamar a la base dentro de este aviso.
        setTimeout(() => loadProfile(s), 0);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const doneRecovering = useCallback(() => setRecovering(false), []);
  const reloadProfile = useCallback(() => loadProfile(session), [loadProfile, session]);

  return (
    <SessionContext.Provider value={{ loading, session, profile, reloadProfile, recovering, doneRecovering }}>
      {children}
    </SessionContext.Provider>
  );
}

export const useSession = () => useContext(SessionContext);
// Atajo para pantallas que solo existen con sesión iniciada.
export const useUserId = () => useContext(SessionContext).session!.user.id;
