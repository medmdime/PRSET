import { NativeTabs } from 'expo-router/unstable-native-tabs';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { NativeModulesBanner } from '@/components/dev/NativeModulesBanner';
import { SessionSheet } from '@/components/logger/SessionSheet';
import { TabBarPresenceContext } from '@/components/navigation/BannerSlot';
import { useUiStore } from '@/store/ui';
import { ids } from '@/testing/ids';
import { useTheme } from '@/theme/ThemeProvider';

// The app opens on Séance: starting a workout is what it is for.
export const unstable_settings = { initialRouteName: '(workout)' };

/**
 * The five tabs, drawn by the platform's own tab bar (UITabBarController on
 * iOS — Liquid Glass from iOS 26 — and Material bottom navigation on Android).
 * Order: Profil · Historique · Séance · Exercices · Soutenir.
 *
 * Each tab is a group hosting its own native Stack, so its root gets a large
 * native title and pushes keep native headers. The session sheet is a
 * sibling rendered after the navigator: it draws above the tab bar.
 */
// The app-wide background is one image drawn at the root. Every native layer
// of the tab navigator has its own opaque default, so each is made clear:
// the tab controller's container, each tab's screen, and its content view.
const SEE_THROUGH = { backgroundColor: 'transparent' } as const;
const CLEAR_HOST = { nativeContainerStyle: SEE_THROUGH } as const;
const CLEAR_SCREEN = { style: SEE_THROUGH } as const;

export default function TabLayout() {
  const { t } = useTranslation();
  const { c } = useTheme();
  // The session sheet covers the tabs when it is open; they are then hidden
  // from assistive technologies, so nothing under the sheet can be activated.
  const covered = useUiStore((s) => s.sessionOpen);
  return (
    <TabBarPresenceContext.Provider value>
      <View style={styles.fill}>
        {/* Development only: names the native modules missing from an outdated dev client. */}
        <NativeModulesBanner />
        <View style={styles.fill} accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}>
        <NativeTabs unstable_nativeProps={CLEAR_HOST} labelVisibilityMode="labeled" tintColor={c.t1} iconColor={{ default: c.t3, selected: c.t1 }} labelStyle={{ default: { color: c.t3 }, selected: { color: c.t1 } }}>
          <NativeTabs.Trigger name="(profile)" testID={ids.tabs.profile} contentStyle={SEE_THROUGH} unstable_nativeProps={CLEAR_SCREEN}>
            <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
            <NativeTabs.Trigger.Label>{t('tabs.profile')}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="(history)" testID={ids.tabs.history} contentStyle={SEE_THROUGH} unstable_nativeProps={CLEAR_SCREEN}>
            <NativeTabs.Trigger.Icon sf={{ default: 'clock', selected: 'clock.fill' }} md="history" />
            <NativeTabs.Trigger.Label>{t('tabs.history')}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="(workout)" testID={ids.tabs.workout} contentStyle={SEE_THROUGH} unstable_nativeProps={CLEAR_SCREEN}>
            <NativeTabs.Trigger.Icon sf="plus" md="add" />
            <NativeTabs.Trigger.Label>{t('tabs.workout')}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="(exercises)" testID={ids.tabs.exercises} contentStyle={SEE_THROUGH} unstable_nativeProps={CLEAR_SCREEN}>
            <NativeTabs.Trigger.Icon sf={{ default: 'dumbbell', selected: 'dumbbell.fill' }} md="fitness_center" />
            <NativeTabs.Trigger.Label>{t('tabs.exercises')}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="(support)" testID={ids.tabs.support} contentStyle={SEE_THROUGH} unstable_nativeProps={CLEAR_SCREEN}>
            <NativeTabs.Trigger.Icon sf={{ default: 'heart', selected: 'heart.fill' }} md="favorite" />
            <NativeTabs.Trigger.Label>{t('tabs.support')}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        </NativeTabs>
        </View>
        <SessionSheet />
      </View>
    </TabBarPresenceContext.Provider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
