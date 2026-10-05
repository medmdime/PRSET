import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/theme/ThemeProvider';
import { headerActions } from '@/components/navigation/header-actions';
import { nativeHeaderOptions } from '@/components/navigation/native-header';
import { useStreakHeader } from '@/components/home/StreakBadge';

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
  const streak = useStreakHeader();
  return (
    <>
    <Stack
      // J-001: transparent so the root app background shows through.
      screenOptions={{ ...nativeHeaderOptions(c, scheme), contentStyle: { backgroundColor: 'transparent' } }}
    >
      <Stack.Screen
        name="history"
        options={{ title: t('tabs.history'), ...headerActions({ right: [streak.action] }) }}
      />
    </Stack>
    {/* iOS: the sheet of the streak item (a bar button item cannot hold one). */}
    {streak.sheet}
    </>
  );
}
