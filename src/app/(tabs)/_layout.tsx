import { Tabs } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { NativeModulesBanner } from '@/components/dev/NativeModulesBanner';
import { SessionSheet } from '@/components/logger/SessionSheet';
import { AppTabBar, type AppTabBarProps } from '@/components/navigation/AppTabBar';
import { TabBarPresenceContext } from '@/components/navigation/BannerSlot';
import { useUiStore } from '@/store/ui';

// The app opens on Séance: starting a workout is what it is for.
const FIRST_TAB = '(workout)';
export const unstable_settings = { initialRouteName: FIRST_TAB };

/**
 * What floats above the tab screens, back to front: the session sheet, then
 * the tab bar. The sheet passes behind the bar, and the bar slides away as
 * the sheet rises.
 */
function TabChrome(props: AppTabBarProps) {
  return (
    <>
      <SessionSheet />
      <AppTabBar {...props} />
    </>
  );
}

/**
 * Wraps every tab screen. While the session sheet is open the screen under it
 * is hidden from assistive technologies, so nothing behind the sheet can be
 * reached by VoiceOver, TalkBack or a test driver.
 */
function TabScreen({ children }: { children: React.ReactNode }) {
  const covered = useUiStore((s) => s.sessionOpen);
  return (
    <View style={styles.fill} accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}>
      {children}
    </View>
  );
}

/**
 * The five tabs — Profil · Historique · Séance · Exercices · Soutenir — on the
 * app's own tab bar (`AppTabBar`).
 *
 * Each tab is a group hosting its own native Stack, so its root gets a large
 * native title and pushes keep native headers. Group names vanish from URLs.
 */
export default function TabLayout() {
  const { t } = useTranslation();
  return (
    // Marks the tab subtree: lists inside leave room for the tab bar (`useBottomInset`).
    <TabBarPresenceContext.Provider value>
      <View style={styles.fill}>
        {/* Development only: names the native modules missing from an outdated dev client. */}
        <NativeModulesBanner />
        <Tabs
          initialRouteName={FIRST_TAB}
          // Android back: through the tabs visited, then out of the app — not to the first tab of the bar.
          backBehavior="history"
          tabBar={(props) => <TabChrome {...props} />}
          screenLayout={({ children }) => <TabScreen>{children}</TabScreen>}
          // Transparent scenes: the app-wide background is one image drawn at the root.
          screenOptions={{ headerShown: false, lazy: true, sceneStyle: { backgroundColor: 'transparent' } }}
        >
          <Tabs.Screen name="(profile)" options={{ title: t('tabs.profile') }} />
          <Tabs.Screen name="(history)" options={{ title: t('tabs.history') }} />
          <Tabs.Screen name="(workout)" options={{ title: t('tabs.workout') }} />
          <Tabs.Screen name="(exercises)" options={{ title: t('tabs.exercises') }} />
          <Tabs.Screen name="(support)" options={{ title: t('tabs.support') }} />
        </Tabs>
      </View>
    </TabBarPresenceContext.Provider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
