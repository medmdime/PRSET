import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme/ThemeProvider';
import { nativeHeaderOptions } from '@/components/navigation/native-header';
import { StreakBadge } from '@/components/home/StreakBadge';

/**
 * Historique tab stack (the journal of workouts; expo-router per-tab Stack): the tab root gets the
 * native large title (Cabinet Grotesk 34, board value) that collapses on
 * scroll; pushes keep native headers. Transparent blurred chrome, `t1` tint,
 * chevron-only back (`minimal` — `headerBackTitleVisible` does not exist in
 * the installed native-stack types, verified in `node_modules`).
 */
export default function HistoryTabLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  return (
    <Stack
      // J-001: transparent so the root app background shows through.
      screenOptions={{ ...nativeHeaderOptions(c, scheme), contentStyle: { backgroundColor: 'transparent' } }}
    >
      <Stack.Screen
        name="history"
        options={{ title: t('tabs.history'), headerRight: () => <StreakBadge compact /> }}
      />
    </Stack>
  );
}
