import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';

/** ‹ back button for settings screens (each screen uses `Screen title` + back). */
export function SettingsBack() {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <IconButton
      icon={
        <Text variant="headline" tone="t1">
          ‹
        </Text>
      }
      label={t('common.back')}
      size={44}
      onPress={() => router.back()}
    />
  );
}
