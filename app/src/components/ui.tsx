// Piezas visuales reutilizables (botones, vidrio, avatares...). Las pantallas se arman con esto,
// así todas se ven iguales y un cambio de estilo se hace en un solo lugar.
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useId, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { useSignedUrl } from '@/lib/photos';
import { Icon, type IconName } from './icon';
import { blob, colors, font, glass, glassLime, glassStrong, personStyle, sectionLabel, shadow } from './theme';

// Vibración cortita al tocar (solo en el celular).
export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}
const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

// ---------- Texto ----------
export function T({ w = 'regular', size = 15, color = colors.ink, center, style, ...props }: TextProps & {
  w?: keyof typeof font; size?: number; color?: string; center?: boolean;
}) {
  return (
    <Text {...props} style={[
      { fontFamily: font[w], fontSize: size, color, lineHeight: Math.round(size * (w === 'display' ? 1.08 : 1.4)) },
      w === 'display' && { letterSpacing: size > 30 ? -0.9 : -0.4 }, center && { textAlign: 'center' }, style,
    ]} />
  );
}
export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[sectionLabel, style]}>{children}</Text>;
}

// ---------- Fondo y estructura ----------
// Fondo azul noche con luces difusas (celeste, lima y azul).
export function Backdrop() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glows = [[colors.sky, 330, 90, 0.42], [colors.lime, 20, 460, 0.26], [colors.blue, 300, 730, 0.62]] as const;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg, pointerEvents: 'none' }]}>
      <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
        <Defs>
          {glows.map(([c, , , o], i) => (
            <RadialGradient key={c} id={`${id}${i}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={c} stopOpacity={o} />
              <Stop offset="0.35" stopColor={c} stopOpacity={o * 0.72} />
              <Stop offset="0.7" stopColor={c} stopOpacity={o * 0.2} />
              <Stop offset="1" stopColor={c} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {glows.map(([c, x, y], i) => <Circle key={c} cx={x} cy={y} r={235} fill={`url(#${id}${i})`} />)}
      </Svg>
    </View>
  );
}

// Pantalla completa: fondo + encabezado + contenido que se desplaza + acción fija abajo.
export function Screen({ children, title, sub, back, close, right, onRefresh, footer, tabs, contentStyle }: {
  children: ReactNode; title?: string; sub?: string; back?: boolean; close?: boolean; right?: ReactNode;
  onRefresh?: () => Promise<unknown>; footer?: ReactNode; tabs?: boolean; contentStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = onRefresh && (
    <RefreshControl refreshing={refreshing} tintColor={colors.lime} onRefresh={async () => {
      setRefreshing(true);
      try { await onRefresh(); } finally { setRefreshing(false); }
    }} />
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Backdrop />
      <ScrollView keyboardShouldPersistTaps="handled" refreshControl={refresh} showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[s.column, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + (tabs ? 124 : 32) }, contentStyle]}>
        {title && (
          <Row style={{ minHeight: 44 }}>
            {back && <RoundButton icon="back" label="Volver" onPress={goBack} />}
            <T w="display" size={back ? 32 : 34} style={{ flex: 1, minWidth: 0 }} numberOfLines={2} accessibilityRole="header">{title}</T>
            {right}
            {close && <RoundButton icon="close" label="Cerrar" onPress={goBack} />}
          </Row>
        )}
        {sub && <T size={16} color={colors.soft} style={{ marginTop: -6 }}>{sub}</T>}
        {children}
      </ScrollView>
      {footer && <View style={[s.column, { paddingTop: 10, paddingBottom: insets.bottom + 20 }]}>{footer}</View>}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.row, style]}>{children}</View>;
}
export function Wrap({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.row, { flexWrap: 'wrap', gap: 8 }, style]}>{children}</View>;
}

// Tarjeta de vidrio. "blur" desenfoca lo de atrás: usarlo cuando hay una foto o contenido debajo.
export function Card({ children, style, strong, blur }: {
  children: ReactNode; style?: StyleProp<ViewStyle>; strong?: boolean; blur?: boolean;
}) {
  return (
    <View style={[s.card, strong ? [glassStrong, shadow] : glass, blur && { overflow: 'hidden' }, style]}>
      {blur && <Blur />}
      {children}
    </View>
  );
}
// El radio va también acá: sin él, en la web asoman las esquinas cuando la tarjeta está inclinada.
export function Blur({ radius = 28 }: { radius?: number }) {
  return <BlurView intensity={38} tint="dark" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]} />;
}

// Lista de filas separadas por una línea fina.
export function ListItem({ title, value, onPress, first, color = colors.ink }: {
  title: string; value?: string; onPress: () => void; first?: boolean; color?: string;
}) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button"
      style={({ pressed }) => [s.item, !first && s.itemLine, pressed && { opacity: 0.7 }]}>
      <T w="semi" color={color} style={{ flex: 1 }} numberOfLines={1}>{title}</T>
      {value ? <T size={14} color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{value}</T> : null}
      <Icon name="next" size={18} color={colors.muted} />
    </Pressable>
  );
}

// ---------- Campos ----------
export function Field({ label, hint, style, ...props }: TextInputProps & { label: string; hint?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6, flexGrow: 1, flexShrink: 1 }}>
      <T w="semi" size={13} color="#CFE6F8">{label}</T>
      <TextInput placeholderTextColor={colors.faint} accessibilityLabel={label} selectionColor={colors.lime} {...props}
        onFocus={(e) => { setFocus(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
        style={[s.input, focus && { borderColor: colors.lime }, props.multiline && s.inputMulti, style]} />
      {hint ? <T size={13} color={colors.muted}>{hint}</T> : null}
    </View>
  );
}

// ---------- Botones ----------
// "primary": la pastilla de vidrio con flecha lima del diseño. "lime": sólida. "secondary": vidrio simple.
export function Button({ title, onPress, variant = 'primary', disabled, style }: {
  title: string; onPress: () => void | Promise<unknown>; variant?: 'primary' | 'lime' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const [busy, setBusy] = useState(false);
  const press = async () => {
    if (busy) return;
    tap();
    setBusy(true);
    try { await onPress(); } catch (e) { showError(e); } finally { setBusy(false); }
  };
  const fg = variant === 'lime' ? colors.bg : variant === 'danger' ? colors.danger : colors.ink;
  return (
    <Pressable onPress={press} disabled={disabled || busy} accessibilityRole="button"
      style={({ pressed }) => [s.button,
        variant === 'primary' && [s.primary, glassStrong, shadow], variant === 'secondary' && glass,
        variant === 'lime' && { backgroundColor: colors.lime },
        disabled && { opacity: 0.45 }, pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] }, style]}>
      {busy && variant !== 'primary' ? <ActivityIndicator color={fg} />
        : <T w="bold" size={variant === 'primary' ? 17 : 15} color={fg}>{title}</T>}
      {variant === 'primary' && (
        <View style={[s.arrow, blob(title.length)]}>
          {busy ? <ActivityIndicator color={colors.bg} /> : <Icon name="arrow" color={colors.bg} stroke={2.4} />}
        </View>
      )}
    </Pressable>
  );
}

export function RoundButton({ icon, onPress, label, size = 44 }: { icon: IconName; onPress: () => void; label: string; size?: number }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityLabel={label} accessibilityRole="button"
      hitSlop={size < 40 ? 8 : 0}
      style={({ pressed }) => [s.center, glass, { width: size, height: size, borderRadius: size / 2 }, pressed && { opacity: 0.7 }]}>
      <Icon name={icon} size={Math.round(size * 0.45)} />
    </Pressable>
  );
}

// Pastilla: opción que se elige (on = lima) o botoncito dentro de una fila.
export function Chip({ text, on, onPress, small, disabled, children }: {
  text: string; on?: boolean; onPress?: () => void; small?: boolean; disabled?: boolean; children?: ReactNode;
}) {
  return (
    <Pressable onPress={onPress && (() => { tap(); onPress(); })} disabled={disabled || !onPress}
      accessibilityRole="button" accessibilityState={{ selected: !!on }}
      style={({ pressed }) => [s.chip, small && { height: 36, paddingHorizontal: 12 }, on ? glassLime : glass, pressed && { opacity: 0.75 }]}>
      <T w={on ? 'bold' : 'semi'} size={small ? 13 : 14} color={on ? colors.lime : colors.ink} numberOfLines={1}>{text}</T>
      {children}
    </Pressable>
  );
}
export function Choice<V extends string>({ options, value, onChange }: {
  options: { value: V; label: string }[]; value: V; onChange: (v: V) => void;
}) {
  return <Wrap>{options.map((o) => <Chip key={o.value} text={o.label} on={o.value === value} onPress={() => onChange(o.value)} />)}</Wrap>;
}

export function Progress({ value, color = colors.lime, height = 8 }: { value: number; color?: string; height?: number }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.track, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

// ---------- Personas ----------
export type Person = { id: string; name: string; avatar?: string | null };
// Óvalo con la foto de perfil o la inicial. "ring" le pone el borde lima.
export function Avatar({ person, size = 44, ring, shape }: { person: Person; size?: number; ring?: boolean; shape?: number }) {
  const url = useSignedUrl(person.avatar);
  const p = personStyle(person.id);
  const b = blob(shape ?? p.shape);
  return (
    <View style={[s.center, b, { width: size, height: size, backgroundColor: p.color, overflow: 'hidden' },
      ring && { borderWidth: size > 60 ? 3 : 2, borderColor: colors.lime }]}>
      {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" />
        : <T w="bold" size={size * 0.38}>{person.name.trim()[0]?.toUpperCase() ?? '?'}</T>}
    </View>
  );
}
export function AvatarStack({ people, size = 34, max = 5 }: { people: Person[]; size?: number; max?: number }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {people.slice(0, max).map((p, i) => (
        <View key={p.id} style={[blob(personStyle(p.id).shape), { padding: 2, backgroundColor: '#13284A', marginLeft: i ? -10 : 0 }]}>
          <Avatar person={p} size={size} />
        </View>
      ))}
    </View>
  );
}

// ---------- Estados ----------
export function EmptyState({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) {
  return (
    <Card strong style={{ alignItems: 'center', gap: 10, paddingVertical: 28 }}>
      <View style={[s.center, blob(0), { width: 60, height: 60, backgroundColor: colors.lime }]}>
        <Icon name={icon} size={26} color={colors.bg} />
      </View>
      <T w="display" size={22} center>{title}</T>
      <T color={colors.soft} center>{text}</T>
      {children}
    </Card>
  );
}
export function Loading() {
  return <View style={[s.center, { flex: 1, backgroundColor: colors.bg }]}><ActivityIndicator size="large" color={colors.lime} /></View>;
}

// Muestra un error de forma que funcione en el celular y en la web.
export function showError(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  if (Platform.OS === 'web') window.alert(msg);
  else Alert.alert('Algo salió mal', msg);
}
export function showInfo(title: string, msg: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}
// Pregunta sí/no (en web usa confirm).
export function confirmAsk(msg: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(msg));
  return new Promise((res) => Alert.alert(msg, undefined, [
    { text: 'Cancelar', style: 'cancel', onPress: () => res(false) },
    { text: 'Sí', style: 'destructive', onPress: () => res(true) },
  ]));
}

const s = StyleSheet.create({
  column: { paddingHorizontal: 20, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 28, padding: 18, gap: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58 },
  itemLine: { borderTopWidth: 1, borderTopColor: colors.line },
  // 16 px como mínimo: con menos, el iPhone hace zoom al tocar el campo.
  input: { ...glass, height: 52, borderRadius: 18, paddingHorizontal: 16, fontFamily: font.medium, fontSize: 16, color: colors.ink, width: '100%' },
  inputMulti: { height: 88, paddingTop: 14, textAlignVertical: 'top' },
  button: { minHeight: 52, borderRadius: 30, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  primary: { height: 60, justifyContent: 'space-between', paddingLeft: 24, paddingRight: 8 },
  arrow: { width: 44, height: 44, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  chip: { height: 40, paddingHorizontal: 14, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
});
