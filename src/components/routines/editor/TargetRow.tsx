// One target row of the routine editor (spec 04.2): index pill with the
// set-type letter, target text, tap → Target sheet.

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import type { SetType } from '@/domain/enums';

const PILL_TONE = { W: 'warm', N: 't2', F: 'fail', D: 'drop' } as const;

export function TargetRow({ n, setType, text, a11y, onPress }: { n: number; setType: SetType; text: string; a11y: string; onPress: () => void }) {
  const { c } = useTheme();
  const tone = PILL_TONE[setType] ?? 't2';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} style={[styles.row, { backgroundColor: c.s1, borderColor: c.line }]}>
      <View style={[styles.pill, { backgroundColor: c.s2, borderColor: c.line }]}>
        <Text variant="caption" tone={tone as never}>
          {setType}
        </Text>
      </View>
      <Text variant="bodySm" style={styles.index}>
        {n}
      </Text>
      <Text variant="bodySm" style={styles.target} numberOfLines={1}>
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10 },
  pill: { width: 28, height: 28, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  index: { minWidth: 20, textAlign: 'center' },
  target: { flex: 1 },
});
