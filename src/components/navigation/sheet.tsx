// Sheets: how a detail, an editor or a settings stack opens over the screen
// it came from. The app uses the platform's own presentation so the gesture
// to dismiss, the grabber, the detents and the dimmed screen behind are the
// system's. One helper so every sheet route agrees; see docs/MOTION.md §4.

import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';

import { AppBackground } from '@/components/ui/AppBackground';
import { IconButton } from '@/components/ui/IconButton';
import { ids } from '@/testing/ids';

/**
 * - `detail`: a full-height sheet for one thing (an exercise, a workout, a routine, an editor, the calendar).
 * - `stack`: a full-height sheet that hosts its own stack of pages (settings, measurements).
 */
export type SheetKind = 'detail' | 'stack';

/**
 * Stack options for a route presented as a sheet: the page sheet on iOS, a
 * modal sliding up on Android. Both can host a nested stack, which the
 * Android bottom sheet cannot.
 *
 * There is deliberately no short "fits its content" variant: the form sheet
 * with detents drew a blank scroll area under a native header when it was
 * tried for the routine preview (react-native-screens 4.26), so every sheet
 * is full height.
 */
export function sheetOptions(kind: SheetKind) {
  return {
    presentation: 'modal' as const,
    animation: Platform.OS === 'android' ? ('slide_from_bottom' as const) : ('default' as const),
    gestureEnabled: true,
    headerLargeTitle: false,
    // A `stack` sheet shows the headers of its own pages, not one of its own.
    ...(kind === 'stack' ? { headerShown: false } : {}),
  };
}

/**
 * The ✕ of a sheet header. `whole` closes the sheet from any page of a
 * `stack` sheet; without it, it goes back one step (which closes a sheet
 * that has a single page).
 */
export function SheetCloseButton({ whole = false }: { whole?: boolean }) {
  const router = useRouter();
  const { t } = useTranslation();
  const onPress = useCallback(() => {
    // Back to the first page of the sheet's own stack, then out of the sheet.
    if (whole && router.canDismiss()) router.dismissAll();
    router.back();
  }, [router, whole]);
  return <IconButton icon="close" label={t('common.close')} size={36} variant="header" onPress={onPress} testID={ids.sheet.close} />;
}

/**
 * The app background, drawn behind the content of a sheet. A sheet is its own
 * native container: the background mounted at the root of the app is not
 * under it. Render it as the last child of the screen so the scroll view
 * stays the first one (the header insets the first scroll view it finds).
 */
export function SheetBackground() {
  return (
    <View pointerEvents="none" style={styles.behind}>
      <AppBackground />
    </View>
  );
}

const styles = StyleSheet.create({
  behind: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: -1 },
});
