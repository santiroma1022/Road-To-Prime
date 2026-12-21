// Entrar o crear cuenta con mail y contraseña (Supabase Auth).
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Icon, Logo } from '@/components/icon';
import { colors, glassLime, glassStrong, shadow } from '@/components/theme';
import { Button, Card, Field, Row, Screen, T, showInfo, tap } from '@/components/ui';
import { signIn, signUp } from '@/lib/db';

type Mode = 'entrar' | 'crear';

export default function Login() {
  const [mode, setMode] = useState<Mode>('entrar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const valid = email.includes('@') && password.length >= 6;

  const submit = async () => {
    if (mode === 'entrar') return signIn(email.trim(), password); // el layout cambia de pantalla solo
    const r = await signUp(email.trim(), password);
    if (!r.session) {
      showInfo('Revisá tu mail', 'Te mandamos un link para confirmar la cuenta. Confirmala y después entrá.');
      setMode('entrar');
    }
  };

  return (
    <Screen contentStyle={{ flexGrow: 1 }}>
      <Row style={{ gap: 10 }}><Logo /><T w="bold">Road to Prime</T></Row>
      <View style={{ flexGrow: 1, minHeight: 200, justifyContent: 'center', alignItems: 'flex-end', paddingRight: 46 }}>
        <View style={[glassStrong, shadow, { width: 128, height: 128, borderRadius: 34, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] }]}>
          <Icon name="dumbbell" size={68} stroke={2.6} />
        </View>
      </View>
      <T w="display" size={40}>Entrená con{'\n'}tus amigos.</T>
      <T color={colors.soft}>Metas semanales, rachas y fotos, en grupo.</T>
      <Card strong style={{ borderRadius: 30, padding: 16, marginHorizontal: -4, marginTop: 8 }}>
        <View style={{ flexDirection: 'row', gap: 6, padding: 4, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.08)' }}>
          {([['entrar', 'Entrar'], ['crear', 'Crear cuenta']] as [Mode, string][]).map(([m, text]) => (
            <Pressable key={m} onPress={() => { tap(); setMode(m); }} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}
              style={[{ flex: 1, height: 40, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }, mode === m && glassLime]}>
              <T w={mode === m ? 'bold' : 'semi'} size={14} color={mode === m ? colors.lime : colors.ink}>{text}</T>
            </Pressable>
          ))}
        </View>
        <Field label="Mail" value={email} onChangeText={setEmail} autoCapitalize="none"
          keyboardType="email-address" autoComplete="email" placeholder="tu@mail.com" />
        <Field label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry
          autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} placeholder="Mínimo 6 caracteres" />
        <Button title={mode === 'entrar' ? 'Entrar' : 'Crear cuenta'} onPress={submit} disabled={!valid} />
        {mode === 'entrar'
          ? <Button variant="ghost" title="¿Te olvidaste la contraseña?" onPress={() => router.push('/recuperar')} />
          : <T size={13} color={colors.muted} center>Tus datos solo los ven los grupos de los que formás parte.</T>}
      </Card>
    </Screen>
  );
}
