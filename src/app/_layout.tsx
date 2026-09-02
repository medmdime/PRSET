import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { useDbMigrations } from '@/db/client';
import { initI18n } from '@/i18n';
import { useSettings } from '@/store/settings';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync();

/** Blocks the tree until SQLite migrations ran. Shows the error instead of a white screen. */
function DbGate({ children }: { children: React.ReactNode }) {
  const { success, error } = useDbMigrations();
  const { c } = useTheme();
  useEffect(() => {
    if (success || error) SplashScreen.hideAsync();
  }, [success, error]);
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
  if (!success) return <View style={[styles.center, { backgroundColor: c.bg }]} />;
  return <>{children}</>;
}

function Root() {
  const { c, scheme } = useTheme();
  return (
    <DbGate>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'default' }}>
        <Stack.Screen name="(tabs)" />
        {/* Onboarding, logger, sheets and detail screens register here as tickets land (docs/ROUTES.md). */}
      </Stack>
    </DbGate>
  );
}

export default function RootLayout() {
  const language = useSettings((s) => s.language);
  initI18n(language);
  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <ThemeProvider>
          <Root />
          {/* rn-primitives portal target (popovers, dialogs, menus) — docs/STACK.md §3 */}
          <PortalHost />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
});
