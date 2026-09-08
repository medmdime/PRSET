import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, screenMargin, space, withAlpha } from '@/theme/tokens';

export interface OnboardingShellProps {
  children: React.ReactNode;
  /** Centre micro label, e.g. "ÉTAPE 1 / 4" — questionnaire only. */
  stepLabel?: string;
  /** 0..1 progress fraction — questionnaire only. */
  progress?: number;
  showBack?: boolean;
  primaryTitle: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  secondaryTitle?: string;
  onSecondary?: () => void;
}

/** 56-pt app-bar row below the status-bar inset (board 0.8): back 44 ·
 * progress track (flex, 4 pt, veil 14 % with white fill) · step caption.
 * The screen title starts 16 pt below the row. */
const APP_BAR_HEIGHT = 56;
const PROGRESS_HEIGHT = 4;
export function OnboardingShell({
  children,
  stepLabel,
  progress,
  showBack = true,
  primaryTitle,
  onPrimary,
  primaryDisabled,
  secondaryTitle,
  onSecondary,
}: OnboardingShellProps) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [dockHeight, setDockHeight] = React.useState(0);
  const progressValue = useSharedValue(0);

  React.useEffect(() => {
    progressValue.set(withSpring(progress ?? 0, spring('ui')));
  }, [progress, progressValue]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressValue.get() * 100}%`,
  }));

  const onDockLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    setDockHeight((prev) => (prev === h ? prev : h));
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      // J-001: transparent so the root app background shows through.
      style={[styles.fill, { backgroundColor: 'transparent' }]}
    >
      <View
        style={[
          styles.appbar,
          {
            paddingTop: insets.top,
            minHeight: APP_BAR_HEIGHT + insets.top,
            // J-001: the top bar is transparent with no hairline (it read as
            // a white band + line); the root background shows through.
            backgroundColor: 'transparent',
          },
        ]}
      >
        <View style={styles.appbarRow}>
          {showBack ? (
            <IconButton icon="chevron-left" size={44} variant="glass" label={t('common.back')} onPress={() => router.back()} />
          ) : (
            <View style={styles.backSpacer} />
          )}
          {progress !== undefined ? (
            <View style={[styles.track, { backgroundColor: withAlpha(c.t1, 0.14) }]}>
              <Animated.View style={[styles.bar, progressStyle, { backgroundColor: c.t1 }]} />
            </View>
          ) : stepLabel ? (
            <Text variant="micro" tone="t3">
              {stepLabel}
            </Text>
          ) : (
            <View />
          )}
          {progress !== undefined && stepLabel ? (
            <Text variant="caption" tone="t3" tabular style={styles.stepCaption}>
              {stepLabel}
            </Text>
          ) : (
            <View style={styles.backSpacer} />
          )}
        </View>
      </View>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[styles.content, { paddingBottom: dockHeight + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      <View
        onLayout={onDockLayout}
        // J-001: the dock is transparent — the scroll content is padded by
        // the dock height so nothing scrolls under it.
        style={[styles.dock, { paddingBottom: insets.bottom + space.lg, backgroundColor: 'transparent' }]}
      >
        <Button title={primaryTitle} size="lg" disabled={primaryDisabled} onPress={onPrimary} />
        {secondaryTitle ? (
          <Button title={secondaryTitle} variant="ghost" size="md" onPress={onSecondary} />
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { height: '100%', borderRadius: radius.progress },
  appbar: {
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  appbarRow: {
    minHeight: APP_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenMargin,
    gap: space.md,
  },
  backSpacer: { width: 44 },
  track: { flex: 1, height: PROGRESS_HEIGHT, borderRadius: radius.pill, overflow: 'hidden' },
  stepCaption: { fontSize: 12, lineHeight: 16 },
  content: { paddingHorizontal: screenMargin, gap: space.md, paddingTop: space.lg },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: screenMargin, paddingTop: space.sm, gap: space.sm },
});
