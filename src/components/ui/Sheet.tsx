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

  useImperativeHandle(ref, () => ({
    present: () => bottomSheetRef.current?.present(),
    dismiss: () => bottomSheetRef.current?.dismiss(),
  }));

  const memoSnapPoints = useMemo(() => snapPoints, [snapPoints]);
  // Board: sheets carry handle 36 × 4 in `t4`. The drop-in documents
  // `handleIndicatorStyle` as platform-controlled (no effect on native), but
  // it is still passed for web/compat — the native indicator stays default.
  const handleIndicatorStyle = useMemo(() => ({ backgroundColor: c.t4, width: 36, height: 4 }), [c]);

  return (
    <BottomSheet
      ref={bottomSheetRef}
      snapPoints={memoSnapPoints}
      index={-1}
      enablePanDownToClose
      onClose={onDismiss}
      backgroundComponent={SheetBackground}
      handleIndicatorStyle={handleIndicatorStyle}
      backgroundStyle={[styles.bg, { backgroundColor: c.s2, borderColor: c.line }]}
      style={detached ? styles.detached : undefined}
    >
      <BottomSheetView style={[styles.content, { backgroundColor: c.s2 }]}>
        <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.dismiss}>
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
  title: { marginTop: space.lg, marginBottom: space.sm },
  detached: { marginHorizontal: space.sm },
});
