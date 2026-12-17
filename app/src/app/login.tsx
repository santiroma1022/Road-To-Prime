// Entrar o crear cuenta con mail y contraseña (Supabase Auth).
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { Button, Card, Field, Muted, Screen, Title, showError, showInfo } from '@/components/ui';
import { signIn, signUp } from '@/lib/db';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const enter = async () => {
    try { await signIn(email.trim(), password); } // al entrar, el layout cambia de pantalla solo
    catch (e) { showError(e); }
  };
  const create = async () => {
    try {
      const r = await signUp(email.trim(), password);
      if (!r.session) {
        showInfo('Revisá tu mail', 'Te mandamos un link para confirmar la cuenta. Confirmala y después tocá "Entrar".');
      }
    } catch (e) { showError(e); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={{ height: 60 }} />
        <Title>Road To Prime</Title>
        <Muted>Llegá a tu mejor versión junto a tus amigos.</Muted>
        <Card>
          <Field label="Mail" value={email} onChangeText={setEmail} autoCapitalize="none"
            keyboardType="email-address" autoComplete="email" placeholder="tu@mail.com" />
          <Field label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry
            placeholder="Mínimo 6 caracteres" />
          <Button title="Entrar" onPress={enter} disabled={!email || password.length < 6} />
          <Button title="Crear cuenta" variant="secondary" onPress={create} disabled={!email || password.length < 6} />
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}
