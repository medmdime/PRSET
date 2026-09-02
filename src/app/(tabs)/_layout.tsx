import { Tabs } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { TabIcon } from './tab-icon';

/**
 * 5 fixed tabs (spec 00 §5): Accueil · Routines · Séance (centre, raised) · Exercices · Profil.
 * The translucent chrome and the raised centre item are refined in ticket T-006.
 */
export default function TabLayout() {
  const { c } = useTheme();
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.nav,
        tabBarInactiveTintColor: c.t3,
        tabBarStyle: {
          backgroundColor: Platform.OS === 'ios' ? c.chrome : c.bg,
          borderTopColor: c.line,
          borderTopWidth: StyleSheet.hairlineWidth,
          position: 'absolute',
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: (p) => <TabIcon name="home" {...p} /> }} />
      <Tabs.Screen name="routines" options={{ title: t('tabs.routines'), tabBarIcon: (p) => <TabIcon name="routines" {...p} /> }} />
      <Tabs.Screen name="workout" options={{ title: t('tabs.workout'), tabBarIcon: (p) => <TabIcon name="workout" {...p} /> }} />
      <Tabs.Screen name="exercises" options={{ title: t('tabs.exercises'), tabBarIcon: (p) => <TabIcon name="exercises" {...p} /> }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: (p) => <TabIcon name="profile" {...p} /> }} />
    </Tabs>
  );
}
