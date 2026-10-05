import type { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { tabBarOffset, tabBarTakesTouches } from '@/domain/session-sheet';
import { haptics } from '@/lib/haptics';
import { useUiStore } from '@/store/ui';
import { ids } from '@/testing/ids';
import { useTheme } from '@/theme/ThemeProvider';
import { space, type Palette } from '@/theme/tokens';

import { TAB_BAR_HEIGHT } from './BannerSlot';
import type { TabIconName } from './tab-icons';
import { TabCenterButton } from './TabCenterButton';
import { TabItem } from './TabItem';

/** What the tab navigator hands to a custom bar (state, descriptors, navigation). */
export type AppTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Height of the fade above the bar: content dissolves before it reaches the icons. */
const FADE_ABOVE = 40;

/**
 * Colour of the bar when it is solid (a workout is in progress, or reduced
 * transparency). The docked session bar resting on it (`SessionSheet`) is
 * painted with the same value, so the two read as one piece.
 */
export function tabBarSolidColor(c: Palette): string {
  return c.bg;
}

type TabName = keyof typeof ids.tabs;

/** `(history)` → `history`: tabs are route groups, the group name is the tab. */
function tabName(routeName: string): TabName {
  return routeName.replace(/^[()]+|[()]+$/g, '') as TabName;
}

/**
 * The tab bar: Profil · Historique · Séance (the centre disc) · Exercices ·
 * Soutenir, drawn with the app's own icons.
 *
 * It is ours rather than the platform's so that it can do two things. It has
 * no material: content fades out above it. And it moves with the session
 * sheet: it slides down, out of the screen, as the sheet rises, and comes back
 * as the sheet docks (`tabBarOffset`), on the UI thread.
 *
 * It is drawn above the session sheet. While a workout is in progress the
 * docked session bar rests on it, so it is then opaque and has no fade.
 */
export function AppTabBar({ state, descriptors, navigation }: AppTabBarProps) {
  const { c, a11y } = useTheme();
  const insets = useSafeAreaInsets();
  const { progress } = useWorkoutPresentation();
  // A workout is in progress: the docked session bar sits on this bar.
  const underSession = useUiStore((s) => s.bannerHeight > 0);
  // The sheet is open: the bar is off screen, and must not be reachable by
  // assistive technologies either. (React learns it when the sheet arrives.)
  const covered = useUiStore((s) => s.sessionOpen);
  const height = TAB_BAR_HEIGHT + insets.bottom;
  const solid = underSession || a11y.reduceTransparency;

  // Touches follow the bar itself, on the UI thread: it answers as soon as it
  // is back, without waiting for the sheet to come to rest.
  const touch = useAnimatedProps(() => ({ pointerEvents: tabBarTakesTouches(progress.get()) ? ('box-none' as const) : ('none' as const) }));
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: tabBarOffset(progress.get(), height + FADE_ABOVE) }] }));

  return (
    <Animated.View
      animatedProps={touch}
      accessibilityElementsHidden={covered}
      importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
      style={[styles.container, { height, backgroundColor: solid ? tabBarSolidColor(c) : 'transparent', borderTopColor: 'transparent' }, slide]}
    >
      {solid ? null : (
        <View style={[StyleSheet.absoluteFill, { top: -FADE_ABOVE }]} pointerEvents="none">
          {/* The fade lives above the bar (transparent → ground over FADE_ABOVE pt); the bar
              itself is almost solid, so nothing stays readable under the labels. */}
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
      )}
      <View style={[styles.row, { paddingBottom: insets.bottom }]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const name = tabName(route.name);
          const label = descriptors[route.key]?.options.title ?? route.name;
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              haptics.selection();
              navigation.navigate(route.name);
            }
          };
          if (name === 'workout') {
            return (
              <View key={route.key} style={styles.centerWrap}>
                <TabCenterButton focused={focused} onPress={onPress} label={label} testID={ids.tabs.workout} />
              </View>
            );
          }
          return <TabItem key={route.key} label={label} iconName={name as TabIconName} focused={focused} onPress={onPress} testID={ids.tabs[name]} />;
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Above the session sheet (zIndex 10): the sheet passes behind the bar.
  container: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 20, borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-around', flex: 1, paddingTop: space.sm },
  centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-start' },
});
