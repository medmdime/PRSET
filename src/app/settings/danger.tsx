import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { eraseLocalData } from '@/db/maintenance';
import { haptics } from '@/lib/haptics';
import { confirm } from '@/store/dialog';
import { space } from '@/theme/tokens';

/** S10 · Zone de danger: destructive confirm → type SUPPRIMER in a Sheet → wipe → onboarding. */
export default function DangerScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const sheetRef = useRef<SheetHandle>(null);
  const [typed, setTyped] = useState('');
  const [wiping, setWiping] = useState(false);
  const word = t('settings.pages.danger.word');
  const matches = typed === word;

  const onErasePress = async () => {
    haptics.rigid();
    const ok = await confirm({
      title: t('settings.pages.danger.title'),
      body: t('settings.pages.danger.body'),
      confirmLabel: t('settings.pages.danger.cta'),
      destructive: true,
    });
    if (ok) {
      setTyped('');
      sheetRef.current?.present();
    }
  };

  const onConfirmWipe = async () => {
    if (!matches || wiping) return;
    setWiping(true);
    try {
      await eraseLocalData(db);
      // Wipe returns to a fresh onboarding: dismiss the settings stack first
      // (G-063) so back never lands on a screen backed by erased data.
      sheetRef.current?.dismiss();
      router.dismissAll();
      router.replace('/onboarding/intro');
    } finally {
      setWiping(false);
    }
  };

  const onSheetDismiss = () => {
    setTyped('');
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };

  return (
    <Screen title={t('settings.danger')} back={goBack}>
      <Card>
        <View style={styles.stack}>
          <Text variant="hSm" tone="fail">
            {t('settings.pages.danger.title')}
          </Text>
          <Text variant="bodySm" tone="t2">
            {t('settings.pages.danger.body')}
          </Text>
          <Button title={t('settings.pages.danger.cta')} variant="destructive" size="md" haptic="rigid" onPress={() => void onErasePress()} />
        </View>
      </Card>
      {/* Confirmation Sheet (radius 24, s2 — from the shared Sheet): Field + destructive lg + ghost cancel. */}
      <Sheet ref={sheetRef} snapPoints={['55%']} onDismiss={onSheetDismiss}>
        <View style={styles.stack}>
          <Text variant="body">{t('settings.pages.danger.typeToConfirm', { word })}</Text>
          <Field value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} placeholder={word} maxLength={16} inSheet returnKeyType="done" onSubmitEditing={() => void onConfirmWipe()} />
          <Button
            title={t('settings.pages.danger.confirm')}
            variant="destructive"
            size="lg"
            haptic="rigid"
            disabled={!matches || wiping}
            onPress={() => void onConfirmWipe()}
          />
          <Button title={t('common.cancel')} variant="ghost" size="md" onPress={() => sheetRef.current?.dismiss()} />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.md },
});
