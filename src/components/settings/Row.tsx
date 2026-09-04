import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, type TextTone } from '@/components/ui/Text';
import { PressableScale } from '@/components/ui/PressableScale';
import { IconChevronRight } from '@/components/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { space, touch } from '@/theme/tokens';

export interface RowProps {
  label: string;
  caption?: string;
  /** Right-side value text (e.g. "kg · cm", "2:00"). */
  value?: string;
  /** Show a › chevron (the row opens a sub-page). */
  chevron?: boolean;
  /** Custom right accessory (toggle, segmented, stepper…). */
  right?: React.ReactNode;
  /** Leading visual (e.g. the plate colour disc). */
  leading?: React.ReactNode;
  onPress?: () => void;
  tone?: TextTone;
  accessibilityLabel?: string;
}

/**
 * One 56 pt settings row: label (+ optional caption) left, value + chevron
 * or a control right (screen spec 08, common anatomy).
 */
export function Row({ label, caption, value, chevron, right, leading, onPress, tone = 't1', accessibilityLabel }: RowProps) {
  const { c } = useTheme();
  const a11y = accessibilityLabel ?? (value ? `${label}, ${value}` : label);
  const content = (
    <View style={styles.inner}>
      {leading}
      <View style={styles.texts}>
        <Text variant="body" tone={tone}>
          {label}
        </Text>
        {caption ? (
          <Text variant="caption" tone="t3">
            {caption}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="bodySm" tone="t3" style={styles.value}>
          {value}
        </Text>
      ) : null}
      {right}
      {chevron ? <IconChevronRight size={16} color={c.t4} /> : null}
    </View>
  );
  if (!onPress) {
    return (
      <View accessibilityRole={chevron ? 'button' : 'text'} accessibilityLabel={a11y} style={styles.row}>
        {content}
      </View>
    );
  }
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} style={styles.row}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 56, justifyContent: 'center', paddingHorizontal: space.lg, paddingVertical: space.sm },
  inner: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min - 16 },
  texts: { flex: 1, gap: space.xxs },
  value: { textAlign: 'right' },
});
