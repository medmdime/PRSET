import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { requestPermission } from '@/lib/notifications';
import { explainerKeys, usePermissionsStore } from '@/store/permissions';
import { space } from '@/theme/tokens';

export function PermissionHost() {
  const pending = usePermissionsStore((s) => s.pending);
  const resolve = usePermissionsStore((s) => s.resolve);
  const sheetRef = useRef<SheetHandle>(null);
  const { t } = useTranslation();

  React.useEffect(() => {
    if (pending) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [pending]);

  if (pending !== 'notifications' && pending !== 'photos' && pending !== 'camera') return null;
  // Same sheet, same layout for all kinds (spec 09 P1/P2): notifications uses
  // permissions.notifications.title/body/cta, photos uses permissions.photos.title/body/cta,
  // camera uses permissions.camera.title/body/cta. The callers trigger the OS
  // prompt after the sheet resolves true; only notifications prompts inline.
  const keys = explainerKeys(pending);

  return (
    <Sheet ref={sheetRef} snapPoints={['42%']} scrim onDismiss={() => resolve(false)}>
      <View style={styles.content}>
        <Text variant="hSm">{t(keys.title)}</Text>
        <Text variant="bodySm" tone="t2">
          {t(keys.body)}
        </Text>
        <View style={styles.buttons}>
          <Button
            title={t(keys.cta)}
            onPress={async () => {
              if (pending === 'notifications') {
                const granted = await requestPermission();
                resolve(granted);
              } else {
                resolve(true);
              }
            }}
          />
          <Button title={t('common.later')} variant="ghost" onPress={() => resolve(false)} />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.md, padding: space.xs },
  buttons: { gap: space.sm, marginTop: space.sm },
});
