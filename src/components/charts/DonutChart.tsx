import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'react-native-reanimated';
import { Pie, PolarChart } from 'victory-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, withAlpha } from '@/theme/tokens';

export interface DonutDatum {
  key: string;
  label: string;
  value: number;
}

export interface DonutChartProps {
  data: DonutDatum[];
  /** Overrides the default centre label (largest slice %). */
  centerLabel?: string;
  /** Donut square size — defaults to a 120-pt canvas (≈ 18-pt ring). */
  size?: number;
  /** Override the OS reduced-motion setting (dev preview toggle). */
  reducedMotion?: boolean;
}

/** 18-pt ring, monochrome `t1` opacity ramp, % in the centre, legend with counts (spec 11.9). */
export function DonutChart({ data, centerLabel, size = 120, reducedMotion }: DonutChartProps) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const reducedOS = useReducedMotion();
  const reduced = reducedMotion ?? reducedOS;
  const animate = reduced ? undefined : ({ type: 'spring', dampingRatio: 1, duration: 400 } as const);

  const total = useMemo(() => data.reduce((s, d) => s + d.value, 0), [data]);
  const largest = useMemo(() => data.reduce<DonutDatum | null>((m, d) => (m === null || d.value > m.value ? d : m), null), [data]);

  const slices = useMemo(() => {
    const n = data.length;
    return data.map((d, i) => {
      const alpha = n > 1 ? 0.9 - i * (0.6 / (n - 1)) : 0.9;
      return { key: d.key, label: d.label, value: d.value, color: withAlpha(c.t1, alpha) };
    });
  }, [data, c.t1]);

  const centerPct = largest && total > 0 ? `${Math.round((largest.value / total) * 100)} %` : '0 %';

  if (total <= 0 || data.length === 0) {
    return (
      <View style={[styles.wrap, { height: size }]}>
        <View style={[styles.donut, { width: size, height: size, borderColor: withAlpha(c.t1, 0.2) }]}>
          <Text variant="numLg" tone="t3">
            {centerLabel ?? centerPct}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={[styles.donut, { width: size, height: size }]}>
        <PolarChart data={slices} colorKey="color" labelKey="label" valueKey="value" explicitSize={{ width: size, height: size }}>
          <Pie.Chart innerRadius="70%">{() => <Pie.Slice animate={animate} />}</Pie.Chart>
        </PolarChart>
        <View pointerEvents="none" style={styles.center}>
          <Text variant="numLg">{centerLabel ?? centerPct}</Text>
        </View>
      </View>
      <View style={styles.legend}>
        {data.map((d) => {
          const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
          return (
            <View key={d.key} style={styles.row}>
              <Text variant="caption">{d.label}</Text>
              <Text variant="caption" tone="t3">
                {t('charts.legendRow', { pct, count: d.value })}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.md, alignSelf: 'center' },
  donut: { borderRadius: radius.pill, borderWidth: 1, borderColor: 'transparent', justifyContent: 'center', alignItems: 'center' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  legend: { gap: space.xs, width: '100%' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
});