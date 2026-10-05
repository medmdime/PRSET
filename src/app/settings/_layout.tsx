import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { headerActions, sheetCloseAction } from '@/components/navigation/header-actions';
import { nativeHeaderOptions } from '@/components/navigation/native-header';
import { SheetBackground } from '@/components/navigation/sheet';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * Settings, presented as a sheet with its own pages. ✕ on the list closes the
 * sheet; a sub-page has the native back chevron and a ✕ on the right that
 * closes the sheet from any depth.
 */
export const unstable_settings = { anchor: 'index' };

export default function SettingsLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.fill}>
    <Stack
      // Transparent pages over the sheet's own copy of the app background.
      screenOptions={{
        ...nativeHeaderOptions(c, scheme),
        headerLargeTitle: false,
        contentStyle: { backgroundColor: 'transparent' },
        ...headerActions({ right: [sheetCloseAction(true)] }),
      }}
    >
      <Stack.Screen name="index" options={{ title: t('settings.title'), ...headerActions({ left: [sheetCloseAction()], right: null }) }} />
      <Stack.Screen name="backup" options={{ title: t('settings.pages.backup.title') }} />
      <Stack.Screen name="backup/restore" options={{ title: t('backup.restoreTitle') }} />
      <Stack.Screen name="units" options={{ title: t('settings.units') }} />
      <Stack.Screen name="workout" options={{ title: t('settings.workout') }} />
      <Stack.Screen name="appearance" options={{ title: t('settings.appearance') }} />
      <Stack.Screen name="notifications" options={{ title: t('settings.notifications') }} />
      <Stack.Screen name="integrations" options={{ title: t('settings.integrations') }} />
      <Stack.Screen name="data" options={{ title: t('settings.data') }} />
      <Stack.Screen name="about" options={{ title: t('settings.about') }} />
      <Stack.Screen name="faq" options={{ title: t('settings.pages.faq.title') }} />
      <Stack.Screen name="licenses" options={{ title: t('settings.pages.about.licenses') }} />
      <Stack.Screen name="sharing" options={{ title: t('settings.sharing') }} />
      <Stack.Screen name="support" options={{ title: t('settings.support') }} />
      <Stack.Screen name="danger" options={{ title: t('settings.danger') }} />
    </Stack>
    <SheetBackground />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
