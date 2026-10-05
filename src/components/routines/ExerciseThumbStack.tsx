// A row of exercise thumbnails that previews a routine at a glance: the first
// `max` exercises, then a « +N » tile for the rest. Decorative for screen
// readers — the card that hosts it reads the exercise names.

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export interface ThumbItem {
  key: string;
  name: string;
  media: string | null;
}

export function ExerciseThumbStack({ items, max = 5, size = 44 }: { items: ThumbItem[]; max?: number; size?: number }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  if (items.length === 0) return null;
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  return (
    <View style={styles.row} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {shown.map((it) => (
        <ExerciseThumb key={it.key} name={it.name} mediaKey={it.media} size={size} />
      ))}
      {rest > 0 ? (
        <View style={[styles.more, { width: size, height: size, backgroundColor: c.s2 }]}>
          <Text variant="caption" tone="t2" tabular>
            {t('routines.summary.more', { count: rest })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s6 },
  more: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
