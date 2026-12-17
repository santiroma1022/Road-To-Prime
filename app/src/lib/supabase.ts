// Conexión con RoadBase (nuestro proyecto de Supabase).
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// La clave "publishable" es pública a propósito: va dentro de cualquier app.
// Lo que protege los datos no es esta clave sino los permisos por fila (RLS) de la base.
// NUNCA pongas acá la clave secreta (sb_secret_... / service_role).
const SUPABASE_URL = 'https://fehsoqmggwijvepxzadh.supabase.co';
const SUPABASE_KEY = 'sb_publishable_TIGIU7LBgtJNe7cjgCtPCA_dFoFExmh';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    // En el celular la sesión se guarda en AsyncStorage para no pedir login cada vez.
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // En la web, si volvés desde el link del mail de confirmación, toma la sesión de la URL.
    detectSessionInUrl: Platform.OS === 'web',
  },
});

// La sesión vence cada tanto y se renueva sola, pero solo mientras la app está abierta.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
