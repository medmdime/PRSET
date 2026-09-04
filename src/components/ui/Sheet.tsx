import { BottomSheet, BottomSheetScrollView, BottomSheetView, type BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import React, { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';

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

  return (
    <BottomSheet
      ref={bottomSheetRef}
      snapPoints={memoSnapPoints}
      index={-1}
      enablePanDownToClose
      onClose={onDismiss}
      backgroundStyle={[styles.bg, { backgroundColor: c.s2, borderColor: c.line }]}
      style={detached ? styles.detached : undefined}
    >
      <BottomSheetView style={styles.content}>
        {title ? <Text variant="hSm" style={styles.title}>{title}</Text> : null}
        {children}
      </BottomSheetView>
    </BottomSheet>
  );
});

export const SheetScrollView = BottomSheetScrollView;

const styles = StyleSheet.create({
  bg: { borderRadius: radius.sheet, borderWidth: StyleSheet.hairlineWidth },
  content: { flex: 1, padding: space.lg },
  title: { marginTop: space.lg, marginBottom: space.sm },
  detached: { marginHorizontal: space.sm },
});
