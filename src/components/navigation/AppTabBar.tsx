import { BlurView } from 'expo-blur';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics } from '@/lib/haptics';
import { TAB_BAR_HEIGHT } from '@/store/ui';
import { useTheme } from '@/theme/ThemeProvider';

import type { TabIconName } from './tab-icons';
import { TabCenterButton } from './TabCenterButton';
import { TabItem } from './TabItem';
import { space } from '@/theme/tokens';

type TabBarState = { routes: { key: string; name: string }[]; index: number };
type TabBarDescriptors = Record<string, { options: { title?: string } }>;
type TabBarNavigation = { emit: (e: { type: string; target: string; canPreventDefault: boolean }) => { defaultPrevented: boolean }; navigate: (name: string) => void };

function baseRouteName(routeName: string): string {
  // H-013: tabs are Stack groups (`(home)` …) — strip the parens.
  return routeName.replace(/^[()]+|[()]+$/g, '');
}

function routeToIconName(routeName: string): TabIconName {
  const base = baseRouteName(routeName);
  if (base === 'index' || base === 'home') return 'home';
  return base as TabIconName;
}

// I-010: iOS 26+ renders tab chrome as glass — ultra-thin material reads like
// the native header; older iOS keeps the chrome material.
const IOS_MAJOR = Platform.OS === 'ios' ? parseInt(String(Platform.Version), 10) : 0;
const USE_ULTRA_THIN = Platform.OS === 'ios' && IOS_MAJOR >= 26;

export function AppTabBar(props: Record<string, unknown>) {
  const { state, descriptors, navigation } = props as unknown as {
    state: TabBarState;
    descriptors: TabBarDescriptors;
    navigation: TabBarNavigation;
  };
  const { c, scheme, a11y } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceTransparency = a11y.reduceTransparency;
  const height = TAB_BAR_HEIGHT + insets.bottom;
  // I-010: transparent blurred surface only — no top rule, no border, no
  // shadow. The native material does the blur; the `chrome` veil stays thin
  // so content shows through. The centre disc keeps its own elevation
  // (shadows.tabDisc in TabCenterButton).
  const blurTint = USE_ULTRA_THIN
    ? scheme === 'light'
      ? 'systemUltraThinMaterialLight'
      : 'systemUltraThinMaterialDark'
    : scheme === 'light'
      ? 'systemChromeMaterialLight'
      : 'systemChromeMaterialDark';

  return (
    <View style={[styles.container, { height, backgroundColor: reduceTransparency ? c.bg : c.chrome }]}>
      {!reduceTransparency ? (
        <BlurView tint={blurTint} intensity={24} blurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
      ) : null}
      {!reduceTransparency ? <View style={[StyleSheet.absoluteFill, { backgroundColor: c.chrome }]} /> : null}
      <View style={[styles.row, { paddingBottom: insets.bottom }]}>
        {state.routes.map((route: { key: string; name: string }, index: number) => {
          const isFocused = state.index === index;
          const descriptor = descriptors[route.key];
          const options = descriptor?.options as unknown as { title?: string };
          const label = options?.title ?? route.name;
          const isWorkout = baseRouteName(route.name) === 'workout';
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!isFocused && !event.defaultPrevented) {
              haptics.selection();
              navigation.navigate(route.name);
            }
          };
          const iconName = routeToIconName(route.name);
          if (isWorkout) {
            return (
              <View key={route.key} style={styles.centerWrap}>
                <TabCenterButton focused={isFocused} onPress={onPress} label={label} />
              </View>
            );
          }
          return <TabItem key={route.key} label={label} iconName={iconName} focused={isFocused} onPress={onPress} />;
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-around', flex: 1, paddingTop: space.sm },
  centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-start' },
});
