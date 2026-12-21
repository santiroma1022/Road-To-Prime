// Identidad visual de Road To Prime ("lima sobre azul"): colores, tipografías, vidrio y óvalos.
// Si querés cambiar el estilo de toda la app, este es el archivo.
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

import type { GroupKind } from '@/lib/db';

export const colors = {
  bg: '#0A1730',            // azul noche: fondo de toda la app
  sheet: '#102240',         // paneles que suben desde abajo
  ink: '#FFFFFF',           // texto principal
  soft: '#DCE8F5',          // texto secundario
  muted: '#CFE3F5',         // detalles chicos
  faint: 'rgba(207,227,245,0.55)', // texto de ejemplo en los campos
  lime: '#D4F25A',          // acento: lo activo, lo logrado, la acción principal
  limeText: '#EAF7B8',
  sky: '#5FB6F2',
  blue: '#2E6BD8',
  photo: '#1F4472',         // fondo mientras carga una foto
  line: 'rgba(255,255,255,0.14)',
  track: 'rgba(255,255,255,0.18)',
  danger: '#FF9C8A',
};

export const font = {
  regular: 'Inter_400Regular', medium: 'Inter_500Medium', semi: 'Inter_600SemiBold', bold: 'Inter_700Bold',
  display: 'InterTight_800ExtraBold', // títulos y números grandes
};

// Superficies de "vidrio": blanco casi transparente con borde fino.
export const glass: ViewStyle = { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)' };
export const glassStrong: ViewStyle = { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' };
export const glassLime: ViewStyle = { backgroundColor: 'rgba(212,242,90,0.20)', borderWidth: 1, borderColor: 'rgba(212,242,90,0.60)' };
export const shadow: ViewStyle = { boxShadow: '0px 18px 40px rgba(3,10,25,0.35)' };

export const sectionLabel: TextStyle = {
  fontFamily: font.bold, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: '#CFE6F8',
};

// Óvalos irregulares. Cada fila: radios horizontales y verticales (en %) de las 4 esquinas,
// en el orden de CSS: arriba-izq, arriba-der, abajo-der, abajo-izq.
const BLOBS = [
  [[46, 54, 38, 62], [40, 36, 64, 60]],
  [[58, 42, 55, 45], [45, 58, 42, 55]],
  [[40, 60, 52, 48], [56, 44, 56, 44]],
  [[62, 38, 46, 54], [52, 60, 40, 48]],
  [[50, 50, 40, 60], [60, 45, 55, 40]],
  [[44, 56, 60, 40], [42, 52, 48, 58]],
];
export function blob(i = 0): ViewStyle {
  const [h, v] = BLOBS[Math.abs(i) % BLOBS.length];
  // La web acepta un radio distinto para cada eje; en el celular usamos el promedio.
  const r = (k: number) => (Platform.OS === 'web' ? `${h[k]}% ${v[k]}%` : `${Math.round((h[k] + v[k]) / 2)}%`);
  return { borderTopLeftRadius: r(0), borderTopRightRadius: r(1), borderBottomRightRadius: r(2), borderBottomLeftRadius: r(3) };
}

export const kindStyle: Record<GroupKind, { icon: 'dumbbell' | 'phone'; label: string }> = {
  entrenamiento: { icon: 'dumbbell', label: 'Entrenamiento' },
  pantalla: { icon: 'phone', label: 'Menos pantalla' },
};

// Color y óvalo estables para cada persona (salen de su id).
const AVATAR_COLORS = ['#3B82C4', '#E2722B', '#2F9E8F', '#8B5CC4', '#C44B8B', '#4BA3C4'];
export function personStyle(id: string): { color: string; shape: number } {
  let h = 2166136261; // hash FNV-1a: mezcla bien los caracteres del id
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  return { color: AVATAR_COLORS[(h >>> 13) % AVATAR_COLORS.length], shape: (h >>> 7) % BLOBS.length };
}
