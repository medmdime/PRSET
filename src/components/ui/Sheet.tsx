import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import React, { forwardRef, useCallback, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { spring } from '@/theme/motion';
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
// NOTE: `containerHeight` is intentionally not passed: `BottomSheetModalProps`
// omits it (deprecated upstream in favour of `containerLayoutState`), so passing
// it would fail typecheck; the modal measures its container internally.
const DEFAULT_SNAP: (string | number)[] = ['50%'];

export const Sheet = forwardRef<SheetHandle, SheetProps>(function Sheet(
  { snapPoints = DEFAULT_SNAP, detached = false, scrim = true, title, onDismiss, children },
  ref,
) {
  const { c } = useTheme();
  const bottomSheetRef = useRef<BottomSheetModal>(null);

  useImperativeHandle(ref, () => ({
    present: () => bottomSheetRef.current?.present(),
    dismiss: () => bottomSheetRef.current?.dismiss(),
  }));

  const memoSnapPoints = useMemo(() => snapPoints, [snapPoints]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) =>
      scrim ? <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.6} pressBehavior="close" /> : null,
    [scrim],
  );

  return (
    <BottomSheetModal
      ref={bottomSheetRef}
      snapPoints={memoSnapPoints}
      enablePanDownToClose
      enableDynamicSizing={false}
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={[styles.handle, { backgroundColor: c.t4 }]}
      backgroundStyle={[styles.bg, { backgroundColor: c.s2, borderColor: c.line }]}
      style={detached ? styles.detached : undefined}
      keyboardBehavior="interactive"
      animationConfigs={spring('sheet')}
      onDismiss={onDismiss}
    >
      <View style={styles.content}>
        {title ? <Text variant="hSm" style={styles.title}>{title}</Text> : null}
        {children}
      </View>
    </BottomSheetModal>
  );
});

export const SheetScrollView = BottomSheetScrollView;

const styles = StyleSheet.create({
  bg: { borderRadius: radius.sheet, borderWidth: StyleSheet.hairlineWidth },
  handle: { width: 36, height: 4, borderRadius: radius.pill },
  content: { flex: 1, padding: space.lg },
  title: { marginTop: space.lg, marginBottom: space.sm },
  detached: { marginHorizontal: space.sm },
});
