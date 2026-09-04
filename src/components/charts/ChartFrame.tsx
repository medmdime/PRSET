import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/ui/EmptyState';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

export interface ChartFrameProps {
  /** Card title — `headline` */
  title?: string;
  /** Subtitle — `caption t3` */
  subtitle?: string;
  /** Big value above the chart — `numLg` */
  headline?: string;
  /** Delta next to the headline — `caption`, prefixed « + » / « − » */
  delta?: string;
  /** Render the compact, illustration-free empty state instead of the chart */
  empty?: boolean;
  onEmptyPress?: () => void;
  /** Chart slot height (default 180) */
  height?: number;
  children?: React.ReactNode;
}

/** Shared chart shell: title, subtitle, headline value + delta, and the chart slot. */
export function ChartFrame({ title, subtitle, headline, delta, empty, onEmptyPress, height = 180, children }: ChartFrameProps) {
  const { t } = useTranslation();
  if (empty) {
    return (
      <EmptyState
        title={t('charts.empty')}
        illustration={null}
        {...(onEmptyPress ? { cta: { title: t('charts.emptyCta'), onPress: onEmptyPress } } : {})}
      />
    );
  }
  const signed = delta && !/^[+\-−]/.test(delta) ? `+${delta}` : delta;
  const a11yLabel = [title, headline ?? subtitle].filter(Boolean).join(', ');
  return (
    <View accessible accessibilityLabel={a11yLabel || undefined} style={styles.container}>
      {title ? <Text variant="headline">{title}</Text> : null}
      {subtitle ? (
        <Text variant="caption" tone="t3">
          {subtitle}
        </Text>
      ) : null}
      {headline || delta ? (
        <View style={styles.headlineRow}>
          {headline ? <Text variant="numLg">{headline}</Text> : null}
          {delta ? (
            <Text variant="caption" tone="t3">
              {signed}
            </Text>
          ) : null}
        </View>
      ) : null}
      <View style={[styles.chart, { height }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.sm },
  headlineRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  chart: { justifyContent: 'center' },
});