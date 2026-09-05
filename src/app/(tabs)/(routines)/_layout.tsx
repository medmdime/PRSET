import { Stack, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/theme/ThemeProvider';
import { nativeHeaderOptions } from '@/components/navigation/native-header';

/**
 * Routines tab stack (H-013): native large title + the "new routine" plus
 * as a header button. The "new folder" button stays in the content — it
 * opens a sheet owned by the screen and cannot live in the layout header.
 */
export default function RoutinesTabLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const onNew = useCallback(() => router.push('/routine/edit'), [router]);
  return (
    <Stack
      // J-001: transparent so the root app background shows through.
      screenOptions={{ ...nativeHeaderOptions(c, scheme), contentStyle: { backgroundColor: 'transparent' } }}
    >
      <Stack.Screen
        name="routines"
        options={{
          title: t('routines.title'),
          headerRight: () => <IconButton icon="plus" label={t('routines.new')} size={36} variant="header" onPress={onNew} />,
        }}
      />
    </Stack>
  );
}
