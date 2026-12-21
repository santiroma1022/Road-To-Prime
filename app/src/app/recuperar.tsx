// Pedir el mail para elegir una contraseña nueva.
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { Icon } from '@/components/icon';
import { blob, colors, glassLime } from '@/components/theme';
import { Button, Card, Field, Screen, T } from '@/components/ui';
import { sendPasswordReset } from '@/lib/db';

export default function Recover() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  // En la web el link vuelve a esta misma página. Desde el celular abre la "Site URL" que está
  // configurada en Supabase (Authentication → URL Configuration): tiene que ser la versión web.
  const send = async () => {
    await sendPasswordReset(email.trim(), Platform.OS === 'web' ? window.location.origin : undefined);
    setSent(true);
  };
  return (
    <Screen title="Recuperar" back>
      <T size={16} color={colors.soft}>Poné tu mail y te mandamos un link para elegir una contraseña nueva.</T>
      <Field label="Mail" value={email} onChangeText={(t) => { setEmail(t); setSent(false); }} autoCapitalize="none"
        keyboardType="email-address" autoComplete="email" placeholder="tu@mail.com" />
      <Button title="Mandarme el link" onPress={send} disabled={!email.includes('@') || sent} />
      {sent && (
        <Card style={[glassLime, { flexDirection: 'row', borderRadius: 24, padding: 16 }]}>
          <View style={[blob(1), { width: 32, height: 32, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }]}>
            <Icon name="check" size={18} color={colors.bg} stroke={3} />
          </View>
          <View style={{ flex: 1 }}>
            <T w="bold" size={14} color={colors.lime}>Listo, revisá tu mail.</T>
            <T size={14} color={colors.limeText}>Si hay una cuenta con ese mail, te llega un link. Fijate también en spam.</T>
          </View>
        </Card>
      )}
    </Screen>
  );
}
