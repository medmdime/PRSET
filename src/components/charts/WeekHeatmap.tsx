import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import {radius, withAlpha, space} from '@/theme/tokens';

export interface HeatmapWeek {
  key: string;
  level: 0 | 1 | 2 | 3 | 4;
  label?: string;
}

export interface WeekHeatmapProps {
  weeks: HeatmapWeek[];
  onPress?: (key: string) => void;
  /** Cells per row — 20 → one row (spec 06.3 §6), 7 → a year grid. */
  columns?: number;
}

const OPACITIES = [0.08, 0.25, 0.45, 0.7, 0.95] as const;

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** 12-pt rounded squares, level 0–4 as `t1` opacity steps (spec 11.9 heatmap). */
export function WeekHeatmap({ weeks, onPress, columns = 20 }: WeekHeatmapProps) {
  const { c } = useTheme();
  return (
    <View style={styles.grid} accessibilityRole="summary">
      {chunk(weeks, columns).map((row, ri) => (
        <View key={ri} style={styles.row}>
          {row.map((w) => (
            <Pressable
              key={w.key}
              accessibilityRole="button"
              accessibilityLabel={w.label ?? w.key}
              accessibilityState={{ disabled: !onPress }}
              hitSlop={6}
              onPress={() => onPress?.(w.key)}
              style={[styles.cell, { backgroundColor: withAlpha(c.t1, OPACITIES[w.level]), borderRadius: radius.xs }]}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: space.xs },
  row: { flexDirection: 'row', gap: space.xs },
  cell: { width: 12, height: 12 },
});