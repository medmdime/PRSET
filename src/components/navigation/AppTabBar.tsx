import { BlurView } from 'expo-blur';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics } from '@/lib/haptics';
import { useReduceTransparency } from '@/lib/a11y';
import { TAB_BAR_HEIGHT } from '@/store/ui';
import { useTheme } from '@/theme/ThemeProvider';

import { TabIcon, type TabIconName } from './tab-icons';
import { TabCenterButton } from './TabCenterButton';
import { TabItem } from './TabItem';

type TabBarState = { routes: Array<{ key: string; name: string }>; index: number };
type TabBarDescriptors = Record<string, { options: { title?: string } }>;
type TabBarNavigation = { emit: (e: { type: string; target: string; canPreventDefault: boolean }) => { defaultPrevented: boolean }; navigate: (name: string) => void };

export function AppTabBar(props: Record<string, unknown>) {
  const { state, descriptors, navigation } = props as unknown as {
    state: TabBarState;
    descriptors: TabBarDescriptors;
    navigation: TabBarNavigation;
  };
  const { c, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceTransparency = useReduceTransparency();
  const height = TAB_BAR_HEIGHT + insets.bottom;

  return (
    <View style={[styles.container, { height, backgroundColor: reduceTransparency ? c.bg : undefined }]}>
      {!reduceTransparency ? (
        <BlurView
          tint={scheme === 'light' ? 'light' : 'dark'}
          intensity={40}
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {!reduceTransparency ? <View style={[StyleSheet.absoluteFill, { backgroundColor: c.chrome }]} /> : null}
      <View style={[styles.highlight, { backgroundColor: c.chromeHighlight, opacity: scheme === 'dark' ? 1 : 0 }]} />
      <View style={[styles.hairline, { backgroundColor: c.line }]} />
      <View style={[styles.row, { paddingBottom: insets.bottom }]}>
        {state.routes.map((route: { key: string; name: string }, index: number) => {
          const isFocused = state.index === index;
          const descriptor = descriptors[route.key];
          const options = descriptor?.options as unknown as { title?: string };
          const label = options?.title ?? route.name;
          const isWorkout = route.name === 'workout';
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!isFocused && !event.defaultPrevented) {
              haptics.selection();
              navigation.navigate(route.name);
            }
          };
          const iconName = route.name as TabIconName;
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
  container: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: 1 },
  hairline: { position: 'absolute', top: 0, left: 0, right: 0, height: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', flex: 1, paddingTop: 6 },
  centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
