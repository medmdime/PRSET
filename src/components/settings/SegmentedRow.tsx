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

/** Inline 56-pt row: label (flex 1, caption under it) left, control (width 120) right (spec 08). */
export function SegmentedRow({ label, caption, options, value, onChange }: SegmentedRowProps) {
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
  texts: { flex: 1, gap: 2 },
  control: { width: 120 },
});
