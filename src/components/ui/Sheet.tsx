import { BottomSheet, BottomSheetScrollView, BottomSheetView, type BottomSheetBackgroundProps, type BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import React, { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View, type ScrollViewProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Text } from './Text';

export interface SheetProps {
  snapPoints?: (string | number)[];
  detached?: boolean;
  scrim?: boolean;
  title?: string;
  onDismiss?: () => void;
  children: React.ReactNode;
}

export interface SheetHandle {
  present(): void;
  dismiss(): void;
}

// Module-level default so every sheet shares one stable snap-points array (G-060).
const DEFAULT_SNAP: (string | number)[] = ['50%'];

/**
 * I-016: height of the native grabber zone the `s2` content wrapper covers.
 * Board (DESIGN.md): handle 36 × 4 with ~8 pt breathing room on each side.
 */
const HANDLE_ZONE = 20;

/** The second rest of an Android sheet: full height. */
const ANDROID_FULL = '100%';

/**
 * I-003: opaque `s2` sheet background with the top hairline for the drop-in's
 * `backgroundComponent` slot (web + API compat). The installed native drop-in
 * documents `backgroundComponent` as having no effect on iOS/Android
 * ("Native sheets render their own background", types.d.ts), so the real
 * opaque surface on device is the `BottomSheetView` wrapper below carrying the
 * same `s2` + `line` style; `backgroundStyle` still supplies the iOS
 * `.presentationBackground(_:)` colour.
 */
function SheetBackground({ style }: BottomSheetBackgroundProps) {
  const { c } = useTheme();
  return <View style={[style, styles.opaque, { backgroundColor: c.s2, borderColor: c.line }]} />;
}

export const Sheet = forwardRef<SheetHandle, SheetProps>(function Sheet(
  // H-012: native drop-in. `index={-1}` starts closed; `present()` opens at
  // the first snap point. `enablePanDownToClose` enables swipe-to-dismiss
  // and backdrop-tap dismiss on iOS (one SwiftUI behaviour) plus back
  // button and scrim-tap dismiss on Android. The native sheet moves with
  // the keyboard by itself, so no KeyboardAvoidingView and no special
  // text input are needed; `scrim` stays in the props only so callers keep
  // compiling (the OS draws its own backdrop). The modal presentation
  // confines VoiceOver to the sheet while open. `onDismiss` is an alias of
  // `onClose` in the drop-in (types.d.ts), so it is wired once — wiring both
  // fired every dismiss callback twice (H-019).
  { snapPoints = DEFAULT_SNAP, detached = false, title, onDismiss, children },
  ref,
) {
  const { c } = useTheme();
  const bottomSheetRef = useRef<BottomSheetMethods>(null);
  // The opaque `sheet` colour on both platforms. Android draws exactly the
  // colour it is given, with nothing behind it (M-029). iOS 26 draws a partial
  // sheet on Liquid Glass: with the `s2` veil the screen behind showed through
  // the fields (owner, 2026-10-05: "transparent"), so it gets the same colour.
  const surface = c.sheet;

  useImperativeHandle(ref, () => ({
    present: () => bottomSheetRef.current?.present(),
    dismiss: () => bottomSheetRef.current?.dismiss(),
  }));

  // Android's sheet has two rests, half and full height, and only uses the
  // half one when it is given more than one snap point; with a single point
  // it opens at full height. A second point keeps "one snap point" meaning a
  // partial sheet on both platforms (it can then be pulled up to full height).
  const memoSnapPoints = useMemo(
    () => (Platform.OS === 'android' && snapPoints.length === 1 ? [snapPoints[0]!, ANDROID_FULL] : snapPoints),
    [snapPoints],
  );
  // Board: sheets carry handle 36 × 4 in `t4`. The drop-in documents
  // `handleIndicatorStyle` as platform-controlled (no effect on native), but
  // it is still passed for web/compat — the native indicator is hidden
  // (`handleComponent={null}`, I-016) and drawn by us instead.
  const handleIndicatorStyle = useMemo(() => ({ backgroundColor: c.t4, width: 36, height: 4 }), [c]);

  return (
    <BottomSheet
      ref={bottomSheetRef}
      snapPoints={memoSnapPoints}
      index={-1}
      enablePanDownToClose
      onClose={onDismiss}
      backgroundComponent={SheetBackground}
      // I-016: the native drop-in renders no custom handle on iOS/Android —
      // only `null` (hide the native indicator) vs non-null (default native
      // indicator) is honoured (types.d.ts `handleComponent`). The native
      // indicator cannot be covered by our wrapper, so it is hidden and our
      // own 36 × 4 `t4` grabber below is the only one (board: sheets row).
      handleComponent={null}
      handleIndicatorStyle={handleIndicatorStyle}
      backgroundStyle={[styles.bg, { backgroundColor: surface, borderColor: c.line }]}
      style={detached ? styles.detached : undefined}
    >
      {/* I-016: the opaque `s2` wrapper covers the whole sheet including the
          grabber zone — negative top margin over the native handle area, top
          corners rounded `radius.sheet`, own grabber drawn inside. */}
      <BottomSheetView
        style={[
          styles.content,
          {
            backgroundColor: surface,
            marginTop: -HANDLE_ZONE,
            paddingTop: space.lg + HANDLE_ZONE,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
          },
        ]}
      >
        <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.dismiss}>
          <View style={[styles.grabber, { backgroundColor: c.t4 }]} />
          {title ? <Text variant="hSm" style={styles.title}>{title}</Text> : null}
          {children}
        </Pressable>
      </BottomSheetView>
    </BottomSheet>
  );
});

/**
 * I-003: sheet scroll view with drag-to-dismiss keyboard behaviour
 * (`interactive` on iOS, `on-drag` on Android) and handled taps so fields
 * keep focus on tap but the keyboard falls on drag. Callers may override.
 */
export const SheetScrollView = forwardRef<React.ElementRef<typeof BottomSheetScrollView>, ScrollViewProps>(
  function SheetScrollView({ keyboardDismissMode, keyboardShouldPersistTaps, ...rest }, ref) {
    return (
      <BottomSheetScrollView
        ref={ref}
        {...rest}
        keyboardDismissMode={keyboardDismissMode ?? (Platform.OS === 'ios' ? 'interactive' : 'on-drag')}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps ?? 'handled'}
      />
    );
  },
);

const styles = StyleSheet.create({
  bg: { borderRadius: radius.sheet, borderWidth: StyleSheet.hairlineWidth },
  content: { flex: 1, padding: space.lg },
  // Opaque drop-in background slot: `s2` surface, top radius, hairline.
  opaque: { flex: 1, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderWidth: StyleSheet.hairlineWidth },
  // Tap on the sheet's empty area dismisses the keyboard; child presses still
  // work (plain Pressable never swallows them, it only sees the tap itself).
  dismiss: { flex: 1 },
  // I-016: our own grabber (board: 36 × 4, `t4`), centred above the title.
  grabber: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: space.sm },
  title: { marginTop: space.lg, marginBottom: space.sm },
  detached: { marginHorizontal: space.sm },
});
