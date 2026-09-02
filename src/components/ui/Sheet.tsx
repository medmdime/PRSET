import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import React, { forwardRef, useCallback, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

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

export const Sheet = forwardRef<SheetHandle, SheetProps>(function Sheet(
  { snapPoints = ['50%'], detached = false, scrim = true, onDismiss, children },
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
      backgroundStyle={[styles.bg, { backgroundColor: c.s2 }]}
      style={detached ? styles.detached : undefined}
      keyboardBehavior="interactive"
      animationConfigs={spring('sheet')}
      onDismiss={onDismiss}
    >
      <View style={styles.content}>{children}</View>
    </BottomSheetModal>
  );
});

export const SheetScrollView = BottomSheetScrollView;

/**
 * Hook for the "background pushed back 0.96" effect (spec 11.5).
 * Wrap screen content in <Animated.View style={pushStyle} />.
 */
export function useSheetPushBack(isOpen: SharedValue<number>) {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: isOpen.get() ? 0.96 : 1 }],
  }));
  return animatedStyle;
}

const styles = StyleSheet.create({
  bg: { borderRadius: radius.sheet, borderWidth: StyleSheet.hairlineWidth },
  handle: { width: 36, height: 4, borderRadius: 2 },
  content: { flex: 1, padding: 16 },
  detached: { marginHorizontal: 8 },
});
