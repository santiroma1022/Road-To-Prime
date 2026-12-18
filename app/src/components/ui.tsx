// Piezas visuales reutilizables (botones, tarjetas, avatares...). Las pantallas se arman con esto,
// así todas se ven iguales y un cambio de estilo se hace en un solo lugar.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput,
  View, type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';

import { avatarColor, colors, radius, shadow, space } from './theme';

export { colors };
export type IconName = ComponentProps<typeof Ionicons>['name'];

// Vibración cortita al tocar (solo en el celular).
export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

export function Screen({ children, refresh, padBottom = 48 }: {
  children: ReactNode; refresh?: ReactNode; padBottom?: number;
}) {
  return (
    <ScrollView style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[s.screen, { paddingBottom: padBottom }]}
      keyboardShouldPersistTaps="handled" refreshControl={refresh as any}>
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, padded = true }: { children: ReactNode; style?: ViewStyle; padded?: boolean }) {
  return <View style={[s.card, padded && { padding: space.lg }, style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={s.title}>{children}</Text>;
}
export function H2({ children }: { children: ReactNode }) {
  return <Text style={s.h2}>{children}</Text>;
}
// Título de sección chiquito en mayúsculas ("ESTA SEMANA").
export function Section({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={[s.row, { justifyContent: 'space-between', marginTop: space.sm }]}>
      <Text style={s.section}>{children}</Text>{right}
    </View>
  );
}
export function Muted({ children, small, center }: { children: ReactNode; small?: boolean; center?: boolean }) {
  return <Text style={[s.muted, small && { fontSize: 13 }, center && { textAlign: 'center' }]}>{children}</Text>;
}
export function Body({ children, bold }: { children: ReactNode; bold?: boolean }) {
  return <Text style={[s.body, bold && { fontWeight: '700' }]}>{children}</Text>;
}

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6, flexGrow: 1, flexShrink: 1, minWidth: 110 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.faint} {...props}
        onFocus={(e) => { setFocus(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
        style={[s.input, focus && { borderColor: colors.brand, backgroundColor: '#fff' },
          props.multiline && { minHeight: 84, textAlignVertical: 'top' }]} />
      {hint ? <Text style={[s.muted, { fontSize: 12 }]}>{hint}</Text> : null}
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', disabled, icon, color }: {
  title: string; onPress: () => void | Promise<void>; variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean; icon?: IconName; color?: string;
}) {
  const [busy, setBusy] = useState(false);
  const press = async () => {
    if (busy) return;
    tap();
    setBusy(true);
    try { await onPress(); } finally { setBusy(false); }
  };
  const main = color ?? colors.brand;
  const bg = variant === 'primary' ? main : variant === 'secondary' ? '#fff' : 'transparent';
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? colors.danger : variant === 'secondary' ? colors.ink : main;
  return (
    <Pressable onPress={press} disabled={disabled || busy}
      style={({ pressed }) => [s.button, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.border },
        pressed && { transform: [{ scale: 0.98 }] }]}>
      {busy ? <ActivityIndicator color={fg} /> : (
        <View style={[s.row, { gap: 8, flexWrap: 'nowrap' }]}>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={[s.buttonText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

// Botón redondo solo con ícono (ej. "invitar" en el encabezado).
export function IconButton({ icon, onPress, color = colors.ink, bg = '#fff', size = 40, label }: {
  icon: IconName; onPress: () => void; color?: string; bg?: string; size?: number; label?: string;
}) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityLabel={label}
      style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg,
        alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 }]}>
      <Ionicons name={icon} size={size * 0.5} color={color} />
    </Pressable>
  );
}

// Opciones en forma de "pastillas" (ej. tipo de grupo, día).
export function Choice<T extends string>({ options, value, onChange, color = colors.brand }: {
  options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (v: T) => void; color?: string;
}) {
  return (
    <View style={s.row}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <Pressable key={o.value} onPress={() => { tap(); onChange(o.value); }}
            style={[s.chip, on && { backgroundColor: color, borderColor: color }]}>
            {o.icon && <Ionicons name={o.icon} size={15} color={on ? '#fff' : colors.muted} />}
            <Text style={[s.chipText, on && { color: '#fff' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Badge({ text, tone = 'muted', icon }: { text: string; tone?: 'ok' | 'warn' | 'muted' | 'brand'; icon?: IconName }) {
  const map = {
    ok: [colors.ok, colors.okSoft], warn: [colors.warn, colors.warnSoft],
    muted: [colors.muted, '#EFEDE8'], brand: [colors.brand, colors.brandSoft],
  } as const;
  const [fg, bg] = map[tone];
  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      {icon && <Ionicons name={icon} size={12} color={fg} />}
      <Text style={{ color: fg, fontSize: 12, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

// Círculo con las iniciales de la persona, en un color propio.
export function Avatar({ id, name, size = 36 }: { id: string; name: string; size?: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: avatarColor(id),
      alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.38 }}>{initials}</Text>
    </View>
  );
}
// Varios avatares superpuestos ("caras del grupo").
export function AvatarStack({ people, size = 28, max = 5 }: { people: { id: string; name: string }[]; size?: number; max?: number }) {
  const shown = people.slice(0, max);
  return (
    <View style={{ flexDirection: 'row' }}>
      {shown.map((p, i) => (
        <View key={p.id} style={{ marginLeft: i ? -size * 0.3 : 0, borderWidth: 2, borderColor: '#fff', borderRadius: size }}>
          <Avatar id={p.id} name={p.name} size={size} />
        </View>
      ))}
      {people.length > max && (
        <View style={{ marginLeft: -size * 0.3, width: size + 4, height: size + 4, borderRadius: size, backgroundColor: '#EFEDE8',
          alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' }}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: colors.muted }}>+{people.length - max}</Text>
        </View>
      )}
    </View>
  );
}

// Barra de progreso (0 a 1).
export function Progress({ value, color = colors.brand, height = 8 }: { value: number; color?: string; height?: number }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: '#EFEDE8', overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

export function EmptyState({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', gap: space.sm, paddingVertical: 28 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={26} color={colors.brand} />
      </View>
      <Text style={[s.h2, { textAlign: 'center' }]}>{title}</Text>
      <Muted center>{text}</Muted>
      {children}
    </Card>
  );
}

// Botón flotante abajo a la derecha (acción principal de la pantalla).
export function Fab({ icon = 'add', label, onPress, color = colors.brand }: { icon?: IconName; label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [s.fab, { backgroundColor: color, opacity: pressed ? 0.85 : 1 }]}>
      <Ionicons name={icon} size={22} color="#fff" />
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Loading() {
  return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
    <ActivityIndicator size="large" color={colors.brand} />
  </View>;
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.row, style]}>{children}</View>;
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
  screen: { padding: space.lg, gap: space.md, maxWidth: 640, width: '100%', alignSelf: 'center' },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, gap: space.md, ...shadow },
  title: { fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  h2: { fontSize: 18, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  section: { fontSize: 12, fontWeight: '800', color: colors.muted, letterSpacing: 1, textTransform: 'uppercase' },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 20 },
  body: { color: colors.ink, fontSize: 16, lineHeight: 22 },
  label: { fontSize: 13, fontWeight: '700', color: colors.ink },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink, backgroundColor: '#FAF9F7' },
  button: { borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border, backgroundColor: '#fff' },
  chipText: { fontSize: 14, fontWeight: '700', color: colors.ink },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4 },
  fab: { position: 'absolute', right: 18, bottom: 22, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 18, paddingVertical: 14, borderRadius: radius.pill, ...shadow, shadowOpacity: 0.18 },
});
