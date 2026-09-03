import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

import { PermissionHost } from '@/components/permissions/PermissionExplainer';
import { DialogHost } from '@/components/ui/ConfirmDialog';
import { Text } from '@/components/ui/Text';
import { ToastHost } from '@/components/ui/Toast';
import { useDbMigrations } from '@/db/client';
import { initI18n } from '@/i18n';
import { configureHandler } from '@/lib/notifications';
import { useActiveWorkout } from '@/store/active-workout';
import { useSettings } from '@/store/settings';
import { useTimer } from '@/store/timer';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { useAppFonts } from '@/theme/fonts';
import { WorkoutPresentationProvider } from '@/components/logger/WorkoutPresentationProvider';

SplashScreen.preventAutoHideAsync();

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
  const { success: dbReady } = useDbMigrations();
  useEffect(() => {
    if (fontsError) console.warn('[fonts] failed to load, falling back to system font', fontsError);
  }, [fontsError]);
  useEffect(() => {
    configureHandler();
  }, []);
  useEffect(() => {
    if (!dbReady) return;
    Promise.all([useActiveWorkout.getState().hydrate(), useTimer.getState().hydrate()]).catch((e) => console.warn('[hydrate] failed', e));
  }, [dbReady]);
  const { c, scheme } = useTheme();
  return (
    <BootGate fontsReady={fontsReady}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'default' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="dev/kit" options={{ headerShown: false }} />
        <Stack.Screen name="logger" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
      <ToastHost />
      <DialogHost />
      <PermissionHost />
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
            <WorkoutPresentationProvider>
              <Root />
              <PortalHost />
            </WorkoutPresentationProvider>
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
