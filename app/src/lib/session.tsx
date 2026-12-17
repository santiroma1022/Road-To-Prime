// Guarda quién está conectado y su perfil, y lo comparte con todas las pantallas.
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { getProfile, type Profile } from './db';
import { supabase } from './supabase';

type SessionState = {
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  reloadProfile: () => Promise<void>;
};

const SessionContext = createContext<SessionState>({
  loading: true, session: null, profile: null, reloadProfile: async () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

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
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        // setTimeout: Supabase recomienda no llamar a la base dentro de este aviso.
        setTimeout(() => loadProfile(s), 0);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const reloadProfile = useCallback(() => loadProfile(session), [loadProfile, session]);

  return (
    <SessionContext.Provider value={{ loading, session, profile, reloadProfile }}>
      {children}
    </SessionContext.Provider>
  );
}

export const useSession = () => useContext(SessionContext);
// Atajo para pantallas que solo existen con sesión iniciada.
export const useUserId = () => useContext(SessionContext).session!.user.id;
