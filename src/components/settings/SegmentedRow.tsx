import React from 'react';
import { StyleSheet, View } from 'react-native';

import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

interface SegmentedRowProps {
  label: string;
  caption?: string;
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}

/**
 * Settings selection row (spec 08). Two layouts, nothing may clip:
 * - inline: 2 short options → label left, control 120 pt right (row min-height 56);
 * - stacked: more than 2 options or a long label → control full-width on a
 *   second line under the label (row min-height 56 + 8 gap + control 36).
 */
export function SegmentedRow({ label, caption, options, value, onChange }: SegmentedRowProps) {
  const stacked = options.length > 2 || label.length > 20;
  if (stacked) {
    return (
      <View style={styles.stackedRow}>
        <View style={styles.texts}>
          <Text variant="body">{label}</Text>
          {caption ? (
            <Text variant="caption" tone="t3">
              {caption}
            </Text>
          ) : null}
        </View>
        <View style={styles.fullWidth}>
          <SegmentedControl options={options} value={value} onChange={onChange} />
        </View>
      </View>
    );
  }
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text variant="body">{label}</Text>
        {caption ? (
          <Text variant="caption" tone="t3">
            {caption}
          </Text>
        ) : null}
      </View>
      <View style={styles.control}>
        <SegmentedControl options={options} value={value} onChange={onChange} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.lg, paddingVertical: space.sm },
  stackedRow: { flexDirection: 'column', alignItems: 'stretch', gap: space.sm, minHeight: 56, paddingHorizontal: space.lg, paddingVertical: space.sm },
  texts: { flex: 1, gap: 2 },
  control: { width: 120 },
  fullWidth: { height: 36 },
});
