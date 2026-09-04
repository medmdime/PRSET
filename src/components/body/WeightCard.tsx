import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { displayValue, isMovingTowardGoal, trendGlyph } from '@/components/body/format';
import { LineChart } from '@/components/charts/LineChart';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import type { BodyMeasurement } from '@/db/schema';
import { formatNumber, kgToUnit } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

interface WeightCardProps {
  latest: BodyMeasurement | undefined;
  /** Ascending weight entries. */
  list: BodyMeasurement[];
  /** 30-day delta in kg, null when fewer than 2 points. */
  delta: number | null;
  goalKg: number | null;
  onOpen: () => void;
  onAdd: () => void;
}

/** B1 weight card: latest value, 30-day delta, sparkline, goal line (T-060). */
export function WeightCard({ latest, list, delta, goalKg, onOpen, onAdd }: WeightCardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const weightUnit = useSettings((s) => s.weightUnit);
  const lengthUnit = useSettings((s) => s.lengthUnit);
  const units = { weightUnit, lengthUnit };

  const valueText = latest ? displayValue('weight', latest.value, units, locale).text : t('body.noValue');
  const deltaCaption =
    delta == null
      ? null
      : `${trendGlyph(delta > 0.1 ? 'up' : delta < -0.1 ? 'down' : 'flat')} ${delta >= 0 ? '+' : ''}${formatNumber(kgToUnit(delta, weightUnit), locale, 1)} ${weightUnit}`;
  const towardGoal = latest != null && isMovingTowardGoal(latest.value, delta, goalKg);
  const points = list.slice(-30).map((m) => ({ t: m.measuredAt, v: m.value }));

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('body.kinds.weight')} onPress={onOpen}>
      <Card>
        <View style={styles.header}>
          <Text variant="micro" tone="t3">
            {t('body.kinds.weight')}
          </Text>
          <IconButton icon="plus" label={t('body.addWeight')} size={44} onPress={onAdd} />
        </View>
        <View style={styles.valueRow}>
          <Text variant="numLg" tabular>
            {valueText}
          </Text>
          {deltaCaption ? (
            <Text variant="caption" tone={towardGoal ? 'success' : 't3'}>
              {t('body.delta30', { delta: deltaCaption })}
            </Text>
          ) : null}
        </View>
        {latest == null ? (
          <View style={styles.empty}>
            <Text variant="caption" tone="t3">
              {t('body.noWeightYet')}
            </Text>
            <Button title={t('body.emptyCta')} size="sm" onPress={onAdd} />
          </View>
        ) : null}
        {points.length >= 3 ? (
          <View style={styles.spark}>
            <LineChart data={points} height={60} sparkline showMovingAverage goal={goalKg ?? undefined} formatValue={(v) => displayValue('weight', v, units, locale).text} />
          </View>
        ) : null}
        {goalKg != null ? (
          <Text variant="caption" tone="t3">
            {t('body.goalLine', { value: displayValue('weight', goalKg, units, locale).text })}
          </Text>
        ) : null}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm, flexWrap: 'wrap' },
  empty: { gap: space.sm, marginTop: space.sm, alignItems: 'flex-start' },
  spark: { height: 60 },
});
