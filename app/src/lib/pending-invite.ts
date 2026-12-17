// Si alguien abre un link de invitación sin haber iniciado sesión, guardamos el código
// y lo usamos apenas entra.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'pendingInvite';
export const savePendingInvite = (code: string) => AsyncStorage.setItem(KEY, code);
export async function takePendingInvite(): Promise<string | null> {
  const code = await AsyncStorage.getItem(KEY);
  if (code) await AsyncStorage.removeItem(KEY);
  return code;
}
// Acepta el link entero o solo el código.
export function extractCode(text: string): string {
  const t = text.trim();
  return t.match(/unirse\/([a-z0-9]+)/i)?.[1] ?? t;
}
