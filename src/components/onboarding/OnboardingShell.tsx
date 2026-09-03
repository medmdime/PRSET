import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space } from '@/theme/tokens';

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

/** Common chrome for onboarding screens (screen spec 01): app bar 56,
 * absolute bottom dock (primary lg 56 + ghost md 44), keyboard-aware. */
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

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.fill, { backgroundColor: c.bg }]}
    >
      <View style={[styles.appbar, { paddingTop: insets.top }]}>
        {showBack ? (
          <IconButton icon={<Text variant="h">‹</Text>} label={t('common.back')} onPress={() => router.back()} />
        ) : (
          <View style={styles.backSpacer} />
        )}
        {stepLabel ? (
          <Text variant="micro" tone="t3">
            {stepLabel}
          </Text>
        ) : (
          <View />
        )}
        <View style={styles.backSpacer} />
      </View>
      {progress !== undefined ? (
        <View style={styles.progressRow}>
          <View style={[styles.track, { backgroundColor: c.s1 }]}>
            <View style={[styles.fill2, { width: `${Math.round(progress * 100)}%`, backgroundColor: c.t1 }]} />
          </View>
        </View>
      ) : null}
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[styles.content, { paddingBottom: secondaryTitle ? 176 : 128 }]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + space.lg, backgroundColor: c.bg }]}>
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
  fill2: { flex: 1, borderRadius: 2 },
  appbar: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: screenMargin },
  backSpacer: { width: 44 },
  progressRow: { paddingHorizontal: screenMargin, paddingBottom: space.sm },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  content: { paddingHorizontal: screenMargin, gap: space.md, paddingTop: space.sm },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: screenMargin, paddingTop: space.sm, gap: space.sm },
});
