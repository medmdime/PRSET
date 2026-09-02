import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

import { DialogHost } from '@/components/ui/ConfirmDialog';
import { Text } from '@/components/ui/Text';
import { ToastHost } from '@/components/ui/Toast';
import { useDbMigrations } from '@/db/client';
import { initI18n } from '@/i18n';
import { useSettings } from '@/store/settings';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { useAppFonts } from '@/theme/fonts';

SplashScreen.preventAutoHideAsync();

/** Blocks the tree until fonts and SQLite migrations are ready. Shows the error instead of a white screen. */
function BootGate({ children, fontsReady }: { children: React.ReactNode; fontsReady: boolean }) {
  const { success, error } = useDbMigrations();
  const { c } = useTheme();
  useEffect(() => {
    if (fontsReady && (success || error)) SplashScreen.hideAsync();
  }, [fontsReady, success, error]);
  if (!fontsReady || (!success && !error)) return <View style={[styles.center, { backgroundColor: c.bg }]} />;
  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <Text variant="headline">Base de données indisponible</Text>
        <Text tone="t3" align="center">
          {error.message}
        </Text>
      </View>
    );
  }
  return <>{children}</>;
}

function Root() {
  const { ready: fontsReady, error: fontsError } = useAppFonts();
  useEffect(() => {
    if (fontsError) console.warn('[fonts] failed to load, falling back to system font', fontsError);
  }, [fontsError]);
  const { c, scheme } = useTheme();
  return (
    <BootGate fontsReady={fontsReady}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'default' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="dev/kit" options={{ headerShown: false }} />
        {/* Onboarding, logger, sheets and detail screens register here as tickets land (docs/ROUTES.md). */}
      </Stack>
      <ToastHost />
      <DialogHost />
    </BootGate>
  );
}

export default function RootLayout() {
  const language = useSettings((s) => s.language);
  initI18n(language);
  return (
    <GestureHandlerRootView style={styles.fill}>
      <BottomSheetModalProvider>
        <SafeAreaProvider>
          <ThemeProvider>
            <Root />
            {/* rn-primitives portal target (popovers, dialogs, menus) — docs/STACK.md §3 */}
            <PortalHost />
          </ThemeProvider>
        </SafeAreaProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
});
