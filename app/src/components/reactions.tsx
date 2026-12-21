// Reacciones de un entreno: las que ya tiene, y el panel para elegir otro emoji.
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { removeReaction, setReaction, type Workout } from '@/lib/db';
import { colors, font, glass } from './theme';
import { Chip, Choice, T, Wrap, showError, tap } from './ui';

const EMOJIS = {
  Fuerza: ['🔥', '💪', '👏', '🙌', '😤', '🏆', '⚡', '💯', '🥵', '👑', '🫡', '😎', '🚀', '🦍', '🐂', '😂', '❤️', '💚', '💙', '🤝', '🙏'],
  Caras: ['😂', '😍', '😮', '😱', '🤯', '😅', '🥹', '😏', '🤩', '😴', '🫠', '🤣', '😜', '🥶', '😵‍💫', '🤡', '🫣', '😇'],
  Gym: ['🏋️', '🏃', '🚴', '🏊', '🥊', '⚽', '🧘', '🎾', '🏀', '🥇', '🎯', '🧠', '⏱️', '👟', '🦵', '🏅'],
  Comida: ['🍗', '🥩', '🥚', '🍌', '🥑', '🥗', '🍚', '🧉', '☕', '🍕', '🍔', '🍫', '🍺', '🥤'],
};
type Category = keyof typeof EMOJIS;

export function Reactions({ w, uid, onChange }: { w: Workout; uid: string; onChange: () => unknown }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const isMine = w.user_id === uid; // en tu propio entreno solo ves las que te dieron
  const mine = w.reactions.find((r) => r.user_id === uid)?.emoji;
  const count: Record<string, number> = {};
  for (const r of w.reactions) count[r.emoji] = (count[r.emoji] ?? 0) + 1;
  const shown = Object.entries(count).sort((a, b) => b[1] - a[1]);

  const react = async (emoji: string) => {
    setOpen(false);
    if (busy) return;
    setBusy(true);
    try {
      if (mine === emoji) await removeReaction(uid, w.id);
      else await setReaction(uid, w.id, emoji);
      await onChange();
    } catch (e) { showError(e); } finally { setBusy(false); }
  };
  return (
    <Wrap>
      {shown.slice(0, 4).map(([e, n]) => <Chip key={e} small text={`${e} ${n}`} on={mine === e} onPress={isMine ? undefined : () => react(e)} />)}
      {!isMine && !shown.length && <Chip small text="🔥" onPress={() => react('🔥')} />}
      {!isMine && <Chip small text="+" onPress={() => setOpen(true)} />}
      {isMine && !shown.length && <T size={13} color={colors.muted}>Todavía sin reacciones</T>}
      {open && <Sheet name={w.profiles?.name ?? ''} mine={mine} onPick={react} onClose={() => setOpen(false)} />}
    </Wrap>
  );
}

function Sheet({ name, mine, onPick, onClose }: { name: string; mine?: string; onPick: (e: string) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [cat, setCat] = useState<Category>('Fuerza');
  // Con el teclado del celular se puede mandar cualquier emoji: lo aceptamos apenas aparece.
  const typed = (text: string) => {
    const t = text.trim();
    if (t && t.length <= 16 && !/[\w\s.,;:!?¿¡()'"-]/.test(t) && [...t].some((c) => c.codePointAt(0)! > 0x2000)) onPick(t);
  };
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5,12,26,0.55)' }]} onPress={onClose} accessibilityLabel="Cerrar" />
        <View style={[s.sheet, { paddingBottom: insets.bottom + 24 }]}>
          <View style={s.handle} />
          <T w="display" size={24}>Reaccioná a {name}</T>
          <TextInput style={s.input} placeholder="Pegar o escribir un emoji" placeholderTextColor={colors.muted}
            accessibilityLabel="Pegar o escribir un emoji" onChangeText={typed} />
          <Choice<Category> value={cat} onChange={setCat} options={(Object.keys(EMOJIS) as Category[]).map((c) => ({ value: c, label: c }))} />
          <ScrollView style={{ maxHeight: 220 }} keyboardShouldPersistTaps="handled" contentContainerStyle={s.grid}>
            {EMOJIS[cat].map((e) => (
              <Pressable key={e} onPress={() => { tap(); onPick(e); }} accessibilityRole="button" accessibilityLabel={e}
                style={({ pressed }) => [s.emoji, (mine === e || pressed) && { backgroundColor: 'rgba(212,242,90,0.25)' }]}>
                <T size={26}>{e}</T>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  sheet: { backgroundColor: colors.sheet, borderTopLeftRadius: 36, borderTopRightRadius: 36, borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', padding: 18, paddingTop: 12, gap: 12, width: '100%', maxWidth: 480, alignSelf: 'center' },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)' },
  input: { ...glass, height: 46, borderRadius: 23, paddingHorizontal: 16, fontFamily: font.regular, fontSize: 16, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  emoji: { width: `${100 / 7}%`, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
