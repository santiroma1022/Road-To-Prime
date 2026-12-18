// Entrar o crear cuenta con mail y contraseña (Supabase Auth).
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, kindStyle } from '@/components/theme';
import { Button, Card, Field, Muted, showError, showInfo } from '@/components/ui';
import { signIn, signUp } from '@/lib/db';

export default function Login() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'entrar' | 'crear'>('entrar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const valid = email.includes('@') && password.length >= 6;

  const submit = async () => {
    try {
      if (mode === 'entrar') return await signIn(email.trim(), password); // el layout cambia de pantalla solo
      const r = await signUp(email.trim(), password);
      if (!r.session) {
        showInfo('Revisá tu mail', 'Te mandamos un link para confirmar la cuenta. Confirmala y después entrá.');
        setMode('entrar');
      }
    } catch (e) { showError(e); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <LinearGradient colors={kindStyle.entrenamiento.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={[s.hero, { paddingTop: insets.top + 48 }]}>
          <View style={s.logo}><Text style={s.logoText}>RTP</Text></View>
          <Text style={s.title}>Road To Prime</Text>
          <Text style={s.tagline}>Llegá a tu mejor versión junto a tus amigos: se ponen metas, se ven el progreso y se empujan entre todos.</Text>
          <View style={s.pills}>
            <Pill icon="barbell" text="Entrenamiento" />
            <Pill icon="phone-portrait" text="Menos pantalla" />
          </View>
        </LinearGradient>
        <View style={s.form}>
          <Card>
            <Text style={s.formTitle}>{mode === 'entrar' ? 'Entrá a tu cuenta' : 'Creá tu cuenta'}</Text>
            <Field label="Mail" value={email} onChangeText={setEmail} autoCapitalize="none"
              keyboardType="email-address" autoComplete="email" placeholder="tu@mail.com" />
            <Field label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry
              placeholder="Mínimo 6 caracteres" onSubmitEditing={() => valid && submit()} />
            <Button title={mode === 'entrar' ? 'Entrar' : 'Crear cuenta'} onPress={submit} disabled={!valid} />
          </Card>
          <Button variant="ghost" title={mode === 'entrar' ? '¿No tenés cuenta? Creá una' : 'Ya tengo cuenta'}
            onPress={() => setMode(mode === 'entrar' ? 'crear' : 'entrar')} />
          <Muted small center>Tus datos solo los ven los grupos de los que formás parte.</Muted>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Pill({ icon, text }: { icon: 'barbell' | 'phone-portrait'; text: string }) {
  return (
    <View style={s.pill}>
      <Ionicons name={icon} size={14} color="#fff" />
      <Text style={s.pillText}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { paddingHorizontal: 24, paddingBottom: 56, gap: 10, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  logo: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontWeight: '900', fontSize: 18, letterSpacing: 0.5 },
  title: { color: '#fff', fontSize: 38, fontWeight: '900', letterSpacing: -1 },
  tagline: { color: 'rgba(255,255,255,0.95)', fontSize: 16, lineHeight: 22, fontWeight: '500' },
  pills: { flexDirection: 'row', gap: 8, marginTop: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.2)' },
  pillText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  form: { padding: 16, marginTop: -36, gap: 8, maxWidth: 520, width: '100%', alignSelf: 'center' },
  formTitle: { fontSize: 20, fontWeight: '800', color: colors.ink },
});
