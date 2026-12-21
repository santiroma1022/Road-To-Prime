// Íconos de línea del diseño. Para sumar uno: agregá su dibujo a PATHS (caja de 24 x 24).
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { colors } from './theme';

const PATHS = {
  home: ['M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],
  chart: ['M4 20V10M10 20V4M16 20v-7M22 20H2'],
  photo: ['M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z', 'M7 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0', 'M21 15l-5-5L5 21'],
  user: ['M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 'M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6'],
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.94 1.94 0 0 0 3.4 0'],
  flame: ['M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 2-5 5-5 8 0 4 3 7 7 7z'],
  calendar: ['M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z', 'M8 3v4M16 3v4M3 10h18'],
  arrow: ['M7 17L17 7M8 7h9v9'],
  plus: ['M12 5v14M5 12h14'],
  minus: ['M5 12h14'],
  close: ['M6 6l12 12M18 6L6 18'],
  back: ['M15 18l-6-6 6-6'],
  next: ['M9 6l6 6-6 6'],
  check: ['M5 12l5 5L20 7'],
  settings: ['M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 'M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1'],
  dumbbell: ['M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12'],
  phone: ['M9 2h6a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M11 18h2'],
  book: ['M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z', 'M20 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z'],
  link: ['M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7', 'M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7'],
  camera: ['M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z', 'M8.5 13a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0'],
  trash: ['M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'],
  star: ['M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z'],
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, color = colors.ink, stroke = 2 }: {
  name: IconName; size?: number; color?: string; stroke?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {PATHS[name].map((d) => (
        <Path key={d} d={d} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}

// La marca: pesa azul sobre círculo lima.
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Circle cx={16} cy={16} r={16} fill={colors.lime} />
      <G fill={colors.bg}>
        <Rect x={9} y={14.5} width={14} height={3} rx={1} />
        <Rect x={10} y={10.5} width={3} height={11} rx={1} />
        <Rect x={19} y={10.5} width={3} height={11} rx={1} />
      </G>
    </Svg>
  );
}
