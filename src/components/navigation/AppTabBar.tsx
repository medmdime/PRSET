import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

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

export function AppTabBar(props: Record<string, unknown>) {
  const { state, descriptors, navigation } = props as unknown as {
    state: TabBarState;
    descriptors: TabBarDescriptors;
    navigation: TabBarNavigation;
  };
  const { c, a11y } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceTransparency = a11y.reduceTransparency;
  const height = TAB_BAR_HEIGHT + insets.bottom;
  /** Fade run-up above the bar: content dissolves before it reaches the icons. */
  const FADE_ABOVE = 40;
  // K-011: no material — a soft vertical gradient fading upward (transparent
  // at the top edge to `c.bg` at 78 % at the bottom). Icons/labels sit on
  // top; the centre disc keeps its own elevation. Reduce Transparency keeps
  // a solid `c.bg`.

  return (
    <View style={[styles.container, { height, backgroundColor: reduceTransparency ? c.bg : 'transparent' }]}>
      {!reduceTransparency ? (
        <View style={[StyleSheet.absoluteFill, { top: -FADE_ABOVE }]} pointerEvents="none">
          {/* K-015: the fade lives ABOVE the bar (FADE_ABOVE pt of transparent → ground);
              the bar itself is almost solid so nothing stays readable under the labels. */}
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="tabBarFade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={c.bg} stopOpacity={0} />
                <Stop offset={FADE_ABOVE / (height + FADE_ABOVE)} stopColor={c.bg} stopOpacity={0.92} />
                <Stop offset="1" stopColor={c.bg} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width="100%" height="100%" fill="url(#tabBarFade)" />
          </Svg>
        </View>
      ) : null}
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
