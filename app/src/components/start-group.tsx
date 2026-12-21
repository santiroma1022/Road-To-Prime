// "Tu grupo": crear uno o sumarse con el link o código que te pasaron.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { joinGroup } from '@/lib/db';
import { useCurrentGroup } from '@/lib/current-group';
import { extractCode } from '@/lib/pending-invite';
import { Icon } from './icon';
import { blob, colors } from './theme';
import { Button, Card, Field, T, tap } from './ui';

export function StartGroup() {
  const { select } = useCurrentGroup();
  const [text, setText] = useState('');
  const join = async () => {
    select(await joinGroup(extractCode(text)));
    router.dismissTo('/');
  };
  return (
    <>
      <T size={16} color={colors.soft}>Entrenás con un grupo de amigos. Creá uno o sumate con el link que te pasaron.</T>
      <Pressable onPress={() => { tap(); router.push('/crear-grupo'); }} accessibilityRole="button"
        style={({ pressed }) => ({ marginTop: 8, height: 170, borderRadius: 32, backgroundColor: colors.lime, padding: 20,
          justifyContent: 'space-between', transform: [{ rotate: '-2deg' }], opacity: pressed ? 0.9 : 1 })}>
        <View style={[blob(0), { width: 44, height: 44, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }]}>
          <Icon name="plus" size={22} color={colors.lime} stroke={2.4} />
        </View>
        <View style={{ gap: 4 }}>
          <T w="display" size={26} color={colors.bg}>Crear un grupo</T>
          <T w="medium" size={14} color={colors.bg}>Ponele nombre e invitá a tus amigos.</T>
        </View>
      </Pressable>
      <Card strong style={{ marginTop: 14, borderRadius: 32, padding: 20, gap: 14, transform: [{ rotate: '1.5deg' }] }}>
        <T w="display" size={24}>Unirme a un grupo</T>
        <Field label="Link o código de invitación" value={text} onChangeText={setText} autoCapitalize="none"
          autoCorrect={false} placeholder="Pegalo acá" hint="Te lo pasa alguien del grupo." />
        <Button title="Unirme" onPress={join} disabled={!text.trim()} />
      </Card>
    </>
  );
}
