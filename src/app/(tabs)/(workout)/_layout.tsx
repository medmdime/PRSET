import { Stack, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { headerActions } from '@/components/navigation/header-actions';
import { nativeHeaderOptions } from '@/components/navigation/native-header';
import { ids } from '@/testing/ids';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * Séance tab stack: native large title; pushes keep native headers. The
 * folder button opens the routines list (create, folders, reorder, programs).
 */
export default function WorkoutTabLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const onRoutines = useCallback(() => router.push('/routine'), [router]);
  return (
    <Stack
      // Transparent so the app background shows through.
      screenOptions={{ ...nativeHeaderOptions(c, scheme), contentStyle: { backgroundColor: 'transparent' } }}
    >
      <Stack.Screen
        name="workout"
        options={{
          title: t('workout.hubTitle'),
          ...headerActions({ right: [{ kind: 'icon', icon: 'folder', label: t('routines.title'), onPress: onRoutines, testID: ids.workoutTab.routines }] }),
        }}
      />
    </Stack>
  );
}
