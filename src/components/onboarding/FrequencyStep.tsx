import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { spring } from '@/theme/motion';
import { fonts, radius, space } from '@/theme/tokens';

const OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;

/** One goal chip 42×52: veil + hairline, selected = white with ink text. */
function GoalChip({ n, selected, onPick }: { n: number; selected: boolean; onPick: (n: number) => void }) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={t('onboarding.q.frequency.a11y', { count: n })}
      onPressIn={() => {
        haptics.selection();
        scale.set(withSpring(0.92, spring('ui')));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, spring('ui')));
      }}
      onPress={() => onPick(n)}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: c.primary, borderColor: c.primary }
          : { backgroundColor: c.s1, borderColor: c.line },
      ]}
    >
      <Animated.View style={[styles.chipInner, animated]}>
        <Text style={[styles.chipText, { color: selected ? c.ink : c.t3 }]}>{n}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** Questionnaire step 4 · weekly goal 1–7 (required) as 7 chips. */
export function FrequencyStep() {
  const { t } = useTranslation();
  const weeklyGoal = useSettings((s) => s.weeklyGoal);
  const set = useSettings((s) => s.set);

  return (
    <View style={styles.wrap}>
      <Text variant="h" accessibilityRole="header">
        {t('onboarding.q.frequency.title')}
      </Text>
      <Text variant="caption" tone="t3">
        {t('onboarding.q.frequency.subtitle')}
      </Text>
      <Text variant="display" tabular align="center" style={styles.bigNumber}>
        {weeklyGoal}
      </Text>
      <Text variant="micro" tone="t3" align="center">
        {t('onboarding.q.frequency.unit', { count: weeklyGoal })}
      </Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {OPTIONS.map((n) => (
          <GoalChip key={n} n={n} selected={n === weeklyGoal} onPick={(v) => set({ weeklyGoal: v })} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  // 64 pt Cabinet Grotesk with a 72 pt line box: the ascender/descender
  // never exceed the em, so digits (e.g. « 4 ») cannot clip.
  bigNumber: { fontSize: 64, lineHeight: 72, letterSpacing: -1.28 },
  chips: { flexDirection: 'row', gap: space.sm, justifyContent: 'space-between' },
  chip: {
    flex: 1,
    maxWidth: 42,
    height: 52,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipInner: { alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: fonts.sansSemiBold, fontSize: 17, fontVariant: ['tabular-nums'] },
});
