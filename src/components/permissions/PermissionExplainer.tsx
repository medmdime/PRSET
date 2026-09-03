import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { requestPermission } from '@/lib/notifications';
import { usePermissionsStore } from '@/store/permissions';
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

  if (pending !== 'notifications') return null;

  return (
    <Sheet ref={sheetRef} snapPoints={['42%']} scrim onDismiss={() => resolve(false)}>
      <View style={styles.content}>
        <Text variant="hSm">{t('permissions.notifications.title')}</Text>
        <Text variant="bodySm" tone="t2">
          {t('permissions.notifications.body')}
        </Text>
        <View style={styles.buttons}>
          <Button
            title={t('permissions.notifications.cta')}
            onPress={async () => {
              const granted = await requestPermission();
              resolve(granted);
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
