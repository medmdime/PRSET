// Header actions: what a screen puts on the left and on the right of its
// native header, declared once and drawn by the platform it runs on.
//
// iOS: real bar button items (`unstable_headerLeftItems` /
// `unstable_headerRightItems` of the native stack, i.e. `UIBarButtonItem`).
// The system draws them — Liquid Glass capsule on iOS 26, plain bar buttons
// before — so nothing of ours sits inside the system's bubble. A React view
// passed as `headerLeft` / `headerRight` is wrapped in a glass capsule by the
// header: a kit `Button` there is a pill inside a pill.
//
// Android (and anything else): the kit's own `Button` / `IconButton
// variant="header"`, as `headerLeft` / `headerRight`.
//
// Bar button items have no `testID` (react-native-screens 4.26 forwards the
// accessibility label and hint only), so on iOS an end-to-end flow selects
// them by accessibility label — the action's `label`.

import type { MenuAction } from '@expo/ui/community/menu';
import { Stack, router } from 'expo-router';
import type { NativeStackHeaderItem, NativeStackNavigationOptions } from 'expo-router/native-stack';
import type { SFSymbol } from 'expo-symbols';
import React from 'react';
import { Appearance, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Button, type ButtonProps, type ButtonVariant } from '@/components/ui/Button';
import { IconButton, type IconName } from '@/components/ui/IconButton';
import i18n from '@/i18n';
import { haptics } from '@/lib/haptics';
import { useSettings } from '@/store/settings';
import { ids } from '@/testing/ids';
import { palette, space, type ColorScheme, type Palette } from '@/theme/tokens';

import { HEADER_GLASS_IOS_MAJOR, IOS_MAJOR } from './native-header';

/** The glyphs a header may carry: the kit icon on Android, its SF Symbol on iOS. */
export type HeaderIcon = Extract<IconName, 'close' | 'plus' | 'settings' | 'folder' | 'chevron-left' | 'more-horizontal'>;

const SF_SYMBOLS: Record<HeaderIcon, SFSymbol> = {
  close: 'xmark',
  plus: 'plus',
  settings: 'gearshape',
  folder: 'folder',
  'chevron-left': 'chevron.left',
  'more-horizontal': 'ellipsis',
};

interface PressableAction {
  /** Visible title of a text action; accessibility label of an icon action. Always a translated string. */
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Android only: bar button items cannot carry one (see the top of the file). */
  testID?: string;
}

export interface HeaderTextAction extends PressableAction {
  kind: 'text';
  /**
   * `confirm` is the action that validates the screen (« Enregistrer »): the
   * prominent bar button on iOS, the filled kit button on Android. `plain`
   * (default) is everything else (« Annuler », « Exporter »…).
   */
  role?: 'plain' | 'confirm';
  /**
   * Kit variant on Android. Defaults to `primary` for `confirm`, `ghost`
   * otherwise. On iOS only `success` matters: it tints the prominent button.
   */
  variant?: ButtonVariant;
  /** Work in progress: the action cannot be pressed (spinner on Android, disabled item on iOS). */
  loading?: boolean;
  /** Read by screen readers in place of `label`. */
  accessibilityLabel?: string;
  haptic?: ButtonProps['haptic'];
  /** Android only: extra style of the kit button. */
  androidStyle?: StyleProp<ViewStyle>;
}

export interface HeaderIconAction extends PressableAction {
  kind: 'icon';
  icon: HeaderIcon;
}

export interface HeaderMenuAction {
  kind: 'menu';
  /** Accessibility label of the ⋯ trigger. */
  label: string;
  /** Same shape as the `MenuView` drop-in, so one list feeds both platforms. SF Symbol names in `image`. */
  actions: MenuAction[];
  onAction: (id: string) => void;
  /** Android: the kit's own menu trigger (a `MenuView` around a glyph). */
  android: React.ReactElement;
}

export interface HeaderCustomAction {
  kind: 'custom';
  /**
   * A view of ours. On iOS 26 it still gets the system's glass capsule, so it
   * must draw no background and no border of its own. Last resort: prefer a
   * `text`, `icon` or `menu` action.
   */
  element: React.ReactElement;
}

export type HeaderAction = HeaderTextAction | HeaderIconAction | HeaderMenuAction | HeaderCustomAction;

export interface HeaderSides {
  /** Left of the title; replaces the back button. `null` removes what the stack's `screenOptions` put there. */
  left?: HeaderAction[] | null;
  /** Right of the title, in reading order. `null` removes what the stack's `screenOptions` put there. */
  right?: HeaderAction[] | null;
}

type HeaderOptions = Pick<NativeStackNavigationOptions, 'headerLeft' | 'headerRight' | 'unstable_headerLeftItems' | 'unstable_headerRightItems'>;

const NATIVE_ITEMS = Platform.OS === 'ios';
/** `prominent` (tinted glass) exists from iOS 26; before it the confirming action is the bold `done` item. */
const HAS_PROMINENT = IOS_MAJOR >= HEADER_GLASS_IOS_MAJOR;

/**
 * The palette outside React: bar button items are plain data built in the
 * header's own render, where no hook can run. Same rule as `ThemeProvider`
 * (the theme forced in the settings, else the system's); the roles read here
 * (`primary`, `ink`, `success`) are not touched by the accessibility modes.
 */
function currentPalette(): Palette {
  const setting = useSettings.getState().theme;
  const scheme: ColorScheme = setting === 'system' ? (Appearance.getColorScheme() === 'light' ? 'light' : 'dark') : setting;
  return palette(scheme);
}

/** The kit gives feedback at pointer-down; a bar button item only tells us about the press. */
function withHaptic(onPress: () => void, haptic: ButtonProps['haptic'] = 'light'): () => void {
  return () => {
    if (haptic === 'light') haptics.light();
    else if (haptic === 'medium') haptics.medium();
    else if (haptic === 'rigid') haptics.rigid();
    onPress();
  };
}

function nativeItem(action: HeaderAction, c: Palette): NativeStackHeaderItem {
  switch (action.kind) {
    case 'text': {
      const disabled = !!action.disabled || !!action.loading;
      const base = {
        type: 'button' as const,
        label: action.label,
        accessibilityLabel: action.accessibilityLabel ?? action.label,
        disabled,
        onPress: withHaptic(action.onPress, action.haptic),
      };
      if (action.role !== 'confirm') return base;
      const tint = action.variant === 'success' ? c.success : c.primary;
      // iOS 26: a glass capsule filled with the tint, the label in `ink` on
      // it (the kit's own pairing). The colour is set for the enabled states
      // only, so a disabled item keeps the system's dimmed look.
      if (HAS_PROMINENT) return { ...base, variant: 'prominent', tintColor: tint, labelStyle: { color: c.ink, fontWeight: '600' } };
      // Before iOS 26 there is no fill: the bold `done` item, in the header tint (green for `success`).
      return { ...base, variant: 'done', labelStyle: { fontWeight: '600' }, ...(action.variant === 'success' ? { tintColor: tint } : {}) };
    }
    case 'icon':
      return {
        type: 'button',
        // Not drawn next to the symbol; it names the item when iOS folds the right side into an overflow menu.
        label: action.label,
        accessibilityLabel: action.label,
        icon: { type: 'sfSymbol', name: SF_SYMBOLS[action.icon] },
        disabled: !!action.disabled,
        onPress: withHaptic(action.onPress),
      };
    case 'menu':
      return {
        type: 'menu',
        label: action.label,
        accessibilityLabel: action.label,
        icon: { type: 'sfSymbol', name: SF_SYMBOLS['more-horizontal'] },
        menu: {
          items: action.actions.map((item) => ({
            type: 'action' as const,
            label: item.title,
            icon: typeof item.image === 'string' ? { type: 'sfSymbol' as const, name: item.image } : undefined,
            destructive: item.attributes?.destructive,
            disabled: item.attributes?.disabled,
            onPress: () => action.onAction(item.id ?? item.title),
          })),
        },
      };
    case 'custom':
      return { type: 'custom', element: action.element };
  }
}

function KitAction({ action }: { action: HeaderAction }) {
  switch (action.kind) {
    case 'text':
      return (
        <Button
          title={action.label}
          accessibilityLabel={action.accessibilityLabel}
          variant={action.variant ?? (action.role === 'confirm' ? 'primary' : 'ghost')}
          size="sm"
          disabled={action.disabled}
          loading={action.loading}
          haptic={action.haptic}
          style={action.androidStyle}
          onPress={action.onPress}
          testID={action.testID}
        />
      );
    case 'icon':
      return <IconButton icon={action.icon} label={action.label} size={36} variant="header" disabled={action.disabled} onPress={action.onPress} testID={action.testID} />;
    case 'menu':
      return action.android;
    case 'custom':
      return action.element;
  }
}

function kitSide(actions: HeaderAction[]): React.ReactNode {
  if (actions.length === 1) return <KitAction action={actions[0] as HeaderAction} />;
  return (
    <View style={styles.row}>
      {actions.map((action, index) => (
        <KitAction key={index} action={action} />
      ))}
    </View>
  );
}

/**
 * Stack options for the two sides of a native header. Spread into the
 * `options` of a `Stack.Screen` (or into `screenOptions`):
 *
 *     <Stack.Screen
 *       options={{
 *         title: t('profile.edit.title'),
 *         ...headerActions({
 *           left: [{ kind: 'text', label: t('common.cancel'), onPress: () => router.back(), testID: ids.sheet.cancel }],
 *           right: [{ kind: 'text', role: 'confirm', label: t('common.save'), disabled: !canSave, onPress: onSave, testID: ids.sheet.save }],
 *         }),
 *       }}
 *     />
 *
 * A side that is left out is not touched; `null` clears it.
 *
 * In a screen whose handlers read a ref, use `<HeaderActions />` instead:
 * the React Compiler lint refuses a ref-reading closure passed to a function
 * during render, and accepts it as a prop.
 */
export function headerActions({ left, right }: HeaderSides): HeaderOptions {
  const options: HeaderOptions = {};
  if (left !== undefined) {
    const actions = left != null && left.length > 0 ? left : null;
    if (NATIVE_ITEMS) options.unstable_headerLeftItems = actions ? () => actions.map((a) => nativeItem(a, currentPalette())) : undefined;
    // Cleared on iOS too: the stack's `screenOptions` may carry a view there.
    options.headerLeft = actions && !NATIVE_ITEMS ? () => kitSide(actions) : undefined;
  }
  if (right !== undefined) {
    const actions = right != null && right.length > 0 ? right : null;
    if (NATIVE_ITEMS) options.unstable_headerRightItems = actions ? () => actions.map((a) => nativeItem(a, currentPalette())) : undefined;
    options.headerRight = actions && !NATIVE_ITEMS ? () => kitSide(actions) : undefined;
  }
  return options;
}

/**
 * `headerActions` as a component, for a screen (never a layout): render it
 * next to the screen's own `<Stack.Screen options={{ title }} />`; the two
 * sets of options merge.
 *
 *     <HeaderActions right={[{ kind: 'icon', icon: 'plus', label: t('body.addMeasurement'), onPress: () => entryRef.current?.open({ kind }) }]} />
 */
export function HeaderActions({ left, right }: HeaderSides) {
  return <Stack.Screen options={headerActions({ left, right })} />;
}

/**
 * The ✕ of a sheet header, as a header action. `whole` closes the sheet from
 * any page of a `stack` sheet; without it, it goes back one step (which
 * closes a sheet that has a single page).
 */
export function sheetCloseAction(whole = false): HeaderIconAction {
  return {
    kind: 'icon',
    icon: 'close',
    label: i18n.t('common.close'),
    testID: ids.sheet.close,
    onPress: () => {
      // Back to the first page of the sheet's own stack, then out of the sheet.
      if (whole && router.canDismiss()) router.dismissAll();
      router.back();
    },
  };
}

/** `headerActions` for the most common sheet header: ✕ on the left, nothing else changed. */
export function sheetCloseHeader(): HeaderOptions {
  return headerActions({ left: [sheetCloseAction()] });
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
