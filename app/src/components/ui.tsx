// Piezas visuales reutilizables. El estilo es simple a propósito: primero que funcione.
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput,
  View, type TextInputProps, type ViewStyle,
} from 'react-native';

export const colors = {
  brand: '#E4572E', bg: '#F6F5F2', card: '#FFFFFF', text: '#1D1D1F', muted: '#6E6E73',
  border: '#E3E1DC', ok: '#2E9E5B', warn: '#C98A00', danger: '#C0392B',
};

export function Screen({ children, refresh }: { children: ReactNode; refresh?: ReactNode }) {
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={s.screen}
      keyboardShouldPersistTaps="handled" refreshControl={refresh as any}>
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={s.title}>{children}</Text>;
}
export function H2({ children }: { children: ReactNode }) {
  return <Text style={s.h2}>{children}</Text>;
}
export function Muted({ children, small }: { children: ReactNode; small?: boolean }) {
  return <Text style={[s.muted, small && { fontSize: 13 }]}>{children}</Text>;
}
export function Body({ children, bold }: { children: ReactNode; bold?: boolean }) {
  return <Text style={[s.body, bold && { fontWeight: '600' }]}>{children}</Text>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 4, flex: 1 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#A1A1A6" {...props}
        style={[s.input, props.multiline && { minHeight: 70, textAlignVertical: 'top' }]} />
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', disabled }: {
  title: string; onPress: () => void | Promise<void>; variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const press = async () => {
    if (busy) return;
    setBusy(true);
    try { await onPress(); } finally { setBusy(false); }
  };
  const bg = variant === 'primary' ? colors.brand : 'transparent';
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? colors.danger : colors.brand;
  return (
    <Pressable onPress={press} disabled={disabled || busy}
      style={({ pressed }) => [s.button, { backgroundColor: bg, opacity: pressed || disabled ? 0.6 : 1 },
        variant !== 'primary' && { borderWidth: 1, borderColor: variant === 'danger' ? colors.danger : colors.brand }]}>
      {busy ? <ActivityIndicator color={fg} /> : <Text style={[s.buttonText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

// Botones para elegir una opción entre varias (ej. tipo de grupo).
export function Choice<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={s.row}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)}
          style={[s.chip, value === o.value && s.chipActive]}>
          <Text style={[s.chipText, value === o.value && { color: '#fff' }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Badge({ text, tone = 'muted' }: { text: string; tone?: 'ok' | 'warn' | 'muted' }) {
  const c = tone === 'ok' ? colors.ok : tone === 'warn' ? colors.warn : colors.muted;
  return <Text style={[s.badge, { color: c, borderColor: c }]}>{text}</Text>;
}

export function Loading() {
  return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
    <ActivityIndicator size="large" color={colors.brand} />
  </View>;
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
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
  screen: { padding: 16, gap: 14, paddingBottom: 48, maxWidth: 720, width: '100%', alignSelf: 'center' },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 10, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  h2: { fontSize: 18, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 15 },
  body: { color: colors.text, fontSize: 16 },
  label: { fontSize: 13, fontWeight: '600', color: colors.muted },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colors.text, backgroundColor: '#FBFBFA' },
  button: { borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  badge: { fontSize: 12, fontWeight: '700', borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
});
