import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { headerActions, sheetCloseAction } from '@/components/navigation/header-actions';
import { nativeHeaderOptions } from '@/components/navigation/native-header';
import { SheetBackground } from '@/components/navigation/sheet';
import { useTheme } from '@/theme/ThemeProvider';

export const unstable_settings = { anchor: 'index' };

/**
 * Measurements, presented as a sheet with its own pages: the list, one
 * measurement, the progress photos, the comparator. ✕ on the first page
 * closes the sheet; the pages below it have the back chevron and a ✕ on the
 * right that closes the sheet from any depth.
 */
export default function BodyLayout() {
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.fill}>
      <Stack
        screenOptions={{
          ...nativeHeaderOptions(c, scheme),
          headerLargeTitle: false,
          contentStyle: { backgroundColor: 'transparent' },
          ...headerActions({ right: [sheetCloseAction(true)] }),
        }}
      >
        <Stack.Screen name="index" options={{ title: t('body.title'), ...headerActions({ left: [sheetCloseAction()], right: null }) }} />
        <Stack.Screen name="[kind]" />
        <Stack.Screen name="photos" options={{ title: t('photos.title') }} />
        <Stack.Screen name="compare" options={{ title: t('photos.compareTitle') }} />
      </Stack>
      <SheetBackground />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
