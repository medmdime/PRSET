import { PortalHost } from '@rn-primitives/portal';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationTheme } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo } from 'react';
import { AppState, LogBox, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PermissionHost } from '@/components/permissions/PermissionExplainer';
import { AppBackground } from '@/components/ui/AppBackground';
import { Text } from '@/components/ui/Text';
import { ToastHost } from '@/components/ui/Toast';
import * as dbClient from '@/db/client';
import { db } from '@/db/client';
import { initI18n } from '@/i18n';
import { pullWeightIfNeeded } from '@/integrations/health/sync';
import { importStravaActivities } from '@/integrations/strava/import';
import { processQueue } from '@/integrations/strava/queue';
import { useLiveActivity } from '@/integrations/live-activity/use-live-activity';
import { useWidgetActions } from '@/integrations/live-activity/use-widget-actions';
import { configureHandler } from '@/lib/notifications';
import { useDeepLinks } from '@/lib/use-deep-links';
import { useRemindersOnLaunch } from '@/lib/use-reminders-on-launch';
import { configurePurchases } from '@/monetisation/support/purchases';
import { useActiveWorkout } from '@/store/active-workout';
import { useSettings } from '@/store/settings';
import { useTimer } from '@/store/timer';
import { useUiStore } from '@/store/ui';
import { configureGoogle, isGoogleConfigured, signInSilently } from '@/sync/google';
import { useSyncTriggers } from '@/sync/triggers';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { ThemeFade } from '@/theme/ThemeFade';
import { useAppFonts } from '@/theme/fonts';
import { WorkoutPresentationProvider } from '@/components/logger/WorkoutPresentationProvider';
import { space } from '@/theme/tokens';
import { nativeHeaderOptions } from '@/components/navigation/native-header';

SplashScreen.preventAutoHideAsync();

// Development only. PRSET schedules local notifications and never registers
// for push; on a simulator expo-notifications still tries to read a push
// registration at start and logs an error, which LogBox shows as a banner
// over the tab bar on every launch. Nothing is hidden in a release build.
if (__DEV__) LogBox.ignoreLogs(['[expo-notifications] Error reading persisted server registration info']);

function BootGate({ children, fontsReady }: { children: React.ReactNode; fontsReady: boolean }) {
  // Single migration source: only BootGate runs migrations (namespace import keeps
  // this the one call site under src/app).
  const { success, error } = dbClient.useDbMigrations();
  const { c } = useTheme();
  const { t } = useTranslation();
  useEffect(() => {
    if (success) useUiStore.getState().setDbReady(true);
  }, [success]);
  useEffect(() => {
    if (fontsReady && (success || error)) SplashScreen.hideAsync();
  }, [fontsReady, success, error]);
  if (!fontsReady || (!success && !error)) return <View style={[styles.center, { backgroundColor: c.bg }]} />;
  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <Text variant="headline">{t('db.unavailable')}</Text>
        <Text tone="t3" align="center">
          {error.message}
        </Text>
      </View>
    );
  }
  return <>{children}</>;
}

function Root() {
  const { ready: fontsReady } = useAppFonts();
  const dbReady = useUiStore((s) => s.dbReady);
  useDeepLinks();
  useRemindersOnLaunch();
  useSyncTriggers();
  useLiveActivity();
  useWidgetActions();
  useEffect(() => {
    configureHandler();
    // Google Sign-In warm-up (T-080): configure once, then silent re-auth in
    // the background so `currentUser()` is warm. No-ops without env ids.
    if (isGoogleConfigured()) {
      configureGoogle();
      signInSilently().catch(() => {});
    }
    // First launch stamp (T-110): set once, kept across restarts.
    if (useSettings.getState().installedAt == null) {
      useSettings.getState().set({ installedAt: Date.now() });
    }
  }, []);
  useEffect(() => {
    if (!dbReady) return;
    // RevenueCat warm-up after the DB gate (T-091). Silent when keys are missing.
    try {
      configurePurchases();
    } catch {
      // No keys in dev: the support screen falls back to static prices.
    }
    // Hydration failures fall back to empty in-memory state; stores handle null.
    Promise.all([useActiveWorkout.getState().hydrate(), useTimer.getState().hydrate()]).catch(() => {});
  }, [dbReady]);
  useEffect(() => {
    if (!dbReady) return;
    // Strava publish queue (T-101, spec 16.4): drain on foreground so a
    // workout saved offline goes out on the next opening. Never throws.
    // Health weight pull (T-113, spec 07.5): import the latest Health weight
    // when the source of truth is Santé. Same foreground trigger, same
    // never-throw contract.
    // T-102 piggy-backs the same trigger for the cardio import (guarded to
    // at most once every 6 h inside `importStravaActivities`).
    const drain = () => {
      try {
        void processQueue(db).catch(() => {});
        void pullWeightIfNeeded(db).catch(() => {});
      } catch {
        // Never block the UI on network.
      }
      try {
        void importStravaActivities(db).catch(() => {});
      } catch {
        // Import is best-effort on foreground; the settings button retries.
      }
    };
    drain();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') drain();
    });
    return () => sub.remove();
  }, [dbReady]);
  const { c, scheme } = useTheme();
  const { t } = useTranslation();
  // H-013: pushed screens get the native header (large titles, blurred
  // chrome, `t1` tint, chevron-only back). Tab roots own their Stack inside
  // each `(tabs)/(…)` group; nested stacks (settings/import/logger) declare
  // their own screens — only their parent entries are listed here.
  // `headerBackTitleVisible` does not exist in the installed native-stack
  // types (verified in `node_modules`): `minimal` display mode is the
  // chevron-only equivalent. I-009: the options object is shared with the
  // nine stacks (`nativeHeaderOptions`) so the compact title uses the
  // display font everywhere.
  const nativeHeaders = nativeHeaderOptions(c, scheme);
  // Onboarding gate (G-063): the tabs exist only after onboarding, onboarding
  // only before. `Stack.Protected` (verified in `node_modules/expo-router`)
  // enforces it structurally; `index.tsx` keeps the resume-step redirect.
  const onboardingDone = useSettings((s) => s.onboardingDone);
  // J-008: the native stack and the tab navigator paint the *navigation*
  // theme's `colors.background` under every screen (white by default), which
  // covered the app-wide background from J-001. A transparent navigation
  // background lets the root `AppBackground` show through everywhere.
  const navigationTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: 'transparent' } };
  }, [scheme]);
  return (
    <BootGate fontsReady={fontsReady}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <ThemeFade />
      <NavigationTheme value={navigationTheme}>
        <Stack screenOptions={{ ...nativeHeaders, headerBackTitle: t('common.back'), contentStyle: { backgroundColor: 'transparent' }, animation: 'default' }}>
          <Stack.Protected guard={onboardingDone}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack.Protected>
          <Stack.Protected guard={!onboardingDone}>
            <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: true }} />
          </Stack.Protected>
          {/* Nested stacks render their own headers; the entries stay chromeless. */}
          {/* Logger keeps H-007 sheet modal presentation with H-013 chromeless entry. */}
          <Stack.Screen
            name="logger"
            options={{
              headerShown: false,
              presentation: 'modal',
              animation: 'slide_from_bottom',
              gestureEnabled: true,
              sheetGrabberVisible: true,
            }}
          />
          <Stack.Screen name="settings" options={{ headerShown: false }} />
          <Stack.Screen name="import" options={{ headerShown: false }} />
          {/* Editors declare compact headers themselves (Annuler/Enregistrer need local state). */}
          <Stack.Screen name="exercise/edit" options={{ headerLargeTitle: false }} />
          <Stack.Screen name="routine/edit" options={{ headerLargeTitle: false }} />
          <Stack.Screen name="profile/edit" options={{ headerLargeTitle: false }} />
          {/* I-009: the picker and routine detail declare their own native
            headers (title, close/menu, search); the entries keep the sheet
            modal presentation only. */}
          <Stack.Screen
            name="exercise/pick"
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
              gestureEnabled: true,
              sheetGrabberVisible: true,
            }}
          />
          {/* The routines list: a tab before, a pushed screen from Séance until it is merged there (M-015). */}
          <Stack.Screen name="routine/index" options={{ title: t('routines.title') }} />
          <Stack.Screen name="routine/[id]" />
          {/* Titles self-declared in the screens (dynamic names); sheet modal from main. */}
          <Stack.Screen
            name="exercise/[id]"
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
              gestureEnabled: true,
              sheetGrabberVisible: true,
            }}
          />
          <Stack.Screen name="workout/[id]" />
          <Stack.Screen name="routine/program/[id]" />
          <Stack.Screen name="body/[kind]" />
          <Stack.Screen name="routine/programs" options={{ title: t('routines.programs.title') }} />
          <Stack.Screen name="profile/calendar" options={{ title: t('calendar.title') }} />
          <Stack.Screen name="profile/history" options={{ title: t('history.title') }} />
          <Stack.Screen name="profile/records" options={{ title: t('profile.records') }} />
          <Stack.Screen name="body/index" options={{ title: t('body.title') }} />
          <Stack.Screen name="body/photos" options={{ title: t('photos.title') }} />
          <Stack.Screen name="body/compare" options={{ title: t('photos.compareTitle') }} />
          <Stack.Screen name="localhost/strava" options={{ title: t('common.loading') }} />
          <Stack.Screen name="+not-found" options={{ title: t('links.unknown') }} />
          {/* I-009: sheet-style modal with a native header (title + close);
            the sheet chrome (handle, dismiss) is the native grabber. */}
          <Stack.Screen
            name="routine/import"
            options={{ presentation: 'modal', animation: 'slide_from_bottom', gestureEnabled: true, sheetGrabberVisible: true }}
          />
          {/* expo-router rejects Fragment children of Stack: one conditional per dev screen */}
          {__DEV__ ? <Stack.Screen name="dev/kit" options={{ title: 'UI Kit' }} /> : null}
          {__DEV__ ? <Stack.Screen name="dev/charts" options={{ title: 'Charts' }} /> : null}
          {__DEV__ ? <Stack.Screen name="dev/seed" options={{ title: 'Seed' }} /> : null}
          {__DEV__ ? <Stack.Screen name="dev/silhouette" options={{ title: 'Silhouette' }} /> : null}
        </Stack>
      </NavigationTheme>
      <ToastHost />
      <PermissionHost />
    </BootGate>
  );
}

// i18n must exist before the first render: the root stack already reads
// `t()` for its header titles, and a late init logs NO_I18NEXT_INSTANCE on
// every screen (LogBox banner). The settings store is synchronous (MMKV), so
// the stored language is known at module load; switches still go through the
// effect below (G-060).
initI18n(useSettings.getState().language);

/** J-001: the one app-wide background, mounted once inside `ThemeProvider` before the navigators. */
function RootBackground() {
  return <AppBackground />;
}

export default function RootLayout() {
  const language = useSettings((s) => s.language);
  useEffect(() => {
    initI18n(language);
  }, [language]);
  return (
    <GestureHandlerRootView style={styles.fill}>
      <ThemeProvider>
        {/* J-001: the one app-wide background, mounted once before the navigators. */}
        <RootBackground />
        <SafeAreaProvider>
          <WorkoutPresentationProvider>
            <Root />
            <PortalHost />
          </WorkoutPresentationProvider>
        </SafeAreaProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.sm },
});
