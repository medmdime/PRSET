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

/** Label over a full-width SegmentedControl (spec 08: segmented inline ≤ 4 options). */
export function SegmentedRow({ label, caption, options, value, onChange }: SegmentedRowProps) {
  return (
    <View style={styles.wrap}>
      <Text variant="body">{label}</Text>
      <SegmentedControl options={options} value={value} onChange={onChange} />
      {caption ? (
        <Text variant="caption" tone="t3">
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md },
});
