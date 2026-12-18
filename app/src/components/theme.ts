// Identidad visual de Road To Prime: todos los colores, tamaños y sombras salen de acá.
// Si querés cambiar el estilo de toda la app, este es el archivo.
import { Platform } from 'react-native';

import type { GroupKind } from '@/lib/db';

export const colors = {
  bg: '#F4F2EE',          // fondo cálido, no blanco puro
  card: '#FFFFFF',
  ink: '#14161A',         // texto principal
  text: '#14161A',
  muted: '#6B6F76',       // texto secundario
  faint: '#A3A7AE',
  border: '#E6E3DD',
  brand: '#FF5A36',       // naranja "energía": botones y acentos
  brandDark: '#E0431F',
  brandSoft: '#FFE9E2',
  screen: '#5B5BD6',      // violeta para Menos pantalla
  screenSoft: '#ECEBFF',
  ok: '#1F9D55',
  okSoft: '#E3F5EA',
  warn: '#D98E04',
  warnSoft: '#FFF3D6',
  danger: '#D64545',
};

// Cada tipo de grupo tiene su color e ícono, para reconocerlo de un vistazo.
export const kindStyle: Record<GroupKind, {
  color: string; soft: string; icon: 'barbell' | 'phone-portrait'; label: string; gradient: [string, string];
}> = {
  entrenamiento: { color: colors.brand, soft: colors.brandSoft, icon: 'barbell', label: 'Entrenamiento', gradient: ['#FF7A45', '#FF4D5E'] },
  pantalla: { color: colors.screen, soft: colors.screenSoft, icon: 'phone-portrait', label: 'Menos pantalla', gradient: ['#6E6BF0', '#4B3FC4'] },
};

export const radius = { sm: 10, md: 16, lg: 22, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const shadow = Platform.select({
  web: { boxShadow: '0 2px 12px rgba(20,22,26,0.06)' } as object,
  default: { shadowColor: '#14161A', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
});

// Color de avatar estable para cada persona (sale de su id).
const AVATAR_COLORS = ['#FF7A45', '#5B5BD6', '#1F9D55', '#E0A100', '#D6457A', '#2B8FD6', '#8A5CD6', '#3BA99C'];
export function avatarColor(id: string): string {
  let h = 2166136261; // hash FNV-1a: mezcla bien los caracteres del id
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  return AVATAR_COLORS[(h >>> 13) % AVATAR_COLORS.length];
}
