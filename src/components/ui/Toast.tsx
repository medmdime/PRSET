// Toasts are sonner-native's (owner decision 2026-10-05, docs/STACK.md): its
// store, its timers, its enter/exit animation and its swipe to dismiss. What
// is ours is the surface — an opaque card built from the tokens — and the API
// the app calls (`showToast` in `src/store/toast.ts`), which this module
// plugs into sonner.

import React from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';
import { Toaster, toast } from 'sonner-native';

import { runToastAction, setToastPresenter, type ToastItem } from '@/store/toast';
import { ids } from '@/testing/ids';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, screenMargin, space, touch } from '@/theme/tokens';

import { Text } from './Text';

/** Widest a toast gets on a tablet or a phone in landscape. */
const MAX_WIDTH = 480;

/**
 * The toast itself. Opaque on purpose: it is drawn over anything (a list, a
 * sheet, the session), so a veil (`s1`, `s2`) would let the content show
 * through the message. `sheet` is the opaque surface token of both themes.
 */
function ToastCard({ item }: { item: ToastItem }) {
  const { c } = useTheme();
  const { action } = item;
  return (
    <View style={styles.gutter} pointerEvents="box-none">
      <View testID={ids.toast.root} accessibilityLiveRegion="polite" style={[styles.card, action ? styles.cardWithAction : null, { backgroundColor: c.sheet, borderColor: c.line }]}>
        <Text variant="bodySm" style={styles.message}>
          {item.message}
        </Text>
        {action ? (
          <Pressable testID={ids.toast.action} accessibilityRole="button" accessibilityLabel={action.label} hitSlop={space.sm} onPress={() => runToastAction(item)} style={styles.action}>
            <Text variant="button">{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

// sonner keeps one toast per id and updates it in place when the id comes
// back: every toast of the app uses the same id (`TOAST_ID`), so a repeated
// "Série supprimée" replaces the previous one instead of stacking.
setToastPresenter({
  show: (item) => {
    toast.custom(<ToastCard item={item} />, { id: item.id, duration: item.durationMs });
    // Android reads the card through its live region; VoiceOver needs to be told.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(item.message);
  },
  dismiss: (id) => {
    toast.dismiss(id);
  },
});

/**
 * iOS: the toaster is drawn in a view attached to the window itself, mounted
 * only while a toast is on screen — so it lands above whatever is presented at
 * that moment, the native page sheets (`presentation: 'modal'`) included.
 * The library's default overlay also declares itself modal for VoiceOver,
 * which would hide the whole app behind a three-second message: ours does not.
 * Android has no such overlay; sonner raises its container above the screens.
 */
function ToastOverlay({ children }: { children: React.ReactNode }) {
  if (Platform.OS !== 'ios') return <>{children}</>;
  return <FullWindowOverlay unstable_accessibilityContainerViewIsModal={false}>{children}</FullWindowOverlay>;
}

/**
 * Mounted once in the root layout, inside the theme, safe-area and gesture
 * providers. Toasts come down from the top (under the status bar / Dynamic
 * Island): the bottom of the screen belongs to the tab bar, the docked
 * session bar and the numeric keyboard, and a toast must cover none of them.
 * Swipe up to dismiss.
 */
export function ToastHost() {
  const { scheme } = useTheme();
  return <Toaster position="top-center" swipeToDismissDirection="up" visibleToasts={1} theme={scheme} pauseWhenPageIsHidden ToasterOverlayWrapper={ToastOverlay} />;
}

const styles = StyleSheet.create({
  gutter: { width: '100%', paddingHorizontal: screenMargin, alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    minHeight: touch.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardWithAction: { paddingVertical: space.xs, paddingRight: space.sm },
  message: { flex: 1 },
  action: { minWidth: touch.min, minHeight: touch.min, paddingHorizontal: space.sm, alignItems: 'center', justifyContent: 'center' },
});
