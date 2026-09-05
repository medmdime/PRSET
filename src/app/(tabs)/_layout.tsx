import { Tabs } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { View, StyleSheet } from 'react-native';

import { AppTabBar } from '@/components/navigation/AppTabBar';
import { TabBarPresenceContext } from '@/components/navigation/BannerSlot';
import { WorkoutOverlay } from '@/components/logger/WorkoutOverlay';
import { NativeModulesBanner } from '@/components/dev/NativeModulesBanner';

export default function TabLayout() {
  const { t } = useTranslation();
  // I-016: marks the tab subtree so `useBottomInset()` keeps the tab-bar
  // height here and skips it on pushed screens outside.
  return (
    <TabBarPresenceContext.Provider value>
    <View style={styles.fill}>
      {/* K-005: __DEV__-only banner naming the native modules missing from an outdated dev client. */}
      <NativeModulesBanner />
      <Tabs
        tabBar={(props) => <AppTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          lazy: true,
          sceneStyle: { backgroundColor: 'transparent' },
        }}
      >
        {/* H-013: each tab is a group hosting a native Stack, so the tab root
            gets a large native title. Group names vanish from URLs. */}
        <Tabs.Screen name="(home)" options={{ title: t('tabs.home') }} />
        <Tabs.Screen name="(routines)" options={{ title: t('tabs.routines') }} />
        <Tabs.Screen name="(workout)" options={{ title: t('tabs.workout') }} />
        <Tabs.Screen name="(exercises)" options={{ title: t('tabs.exercises') }} />
        <Tabs.Screen name="(profile)" options={{ title: t('tabs.profile') }} />
      </Tabs>
      {/* I-001: the logger is one overlay component above the tab navigator —
          full-screen modal or floating mini card, never a stacked page. */}
      <WorkoutOverlay />
    </View>
    </TabBarPresenceContext.Provider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
