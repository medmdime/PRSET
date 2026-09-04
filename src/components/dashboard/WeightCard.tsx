import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { MeasurementEntrySheet, type MeasurementEntrySheetHandle } from '@/components/body/MeasurementEntrySheet';
import { LineChart } from '@/components/charts/LineChart';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { formatNumber, formatWeight } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

const DAY_MS = 86_400_000;

/** Body weight: raw points dimmed + 7-day average solid + dashed goal; « + » opens the shared entry sheet. */
export function WeightCard({ points }: { points: { t: number; v: number }[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const unit = useSettings((s) => s.weightUnit);
  const goal = useSettings((s) => s.weightGoalKg);
  const sheet = useRef<MeasurementEntrySheetHandle>(null);

  const last = points[points.length - 1];
  const monthAgo = last ? [...points].reverse().find((p) => last.t - p.t >= 30 * DAY_MS) : undefined;
  const subtitle =
    last != null
      ? monthAgo
        ? `${formatWeight(last.v, unit, { locale })} · ${t('dashboard.weight.delta30', { delta: formatWeight(last.v - monthAgo.v, unit, { locale }) })}`
        : t('dashboard.weight.current', { value: formatWeight(last.v, unit, { locale }) })
      : t('dashboard.weight.empty');

  return (
    <Card>
      <ChartFrame
        title={t('dashboard.weight.title')}
        subtitle={subtitle}
        empty={points.length === 0}
        height={points.length === 0 ? 120 : 180}
      >
        <View style={styles.body}>
          <View style={styles.header}>
            <View style={styles.goal}>
              {goal != null ? (
                <Text variant="caption" tone="t3">
                  {t('dashboard.weight.goal', { value: formatWeight(goal, unit, { locale }) })}
                </Text>
              ) : null}
            </View>
            <IconButton icon="plus" size={44} label={t('dashboard.addWeight')} onPress={() => sheet.current?.open({ kind: 'weight' })} />
          </View>
          <LineChart
            data={points.map((p) => ({ t: p.t, v: p.v }))}
            formatValue={(v) => formatNumber(v, locale, 1)}
            goal={goal ?? undefined}
            showMovingAverage
          />
        </View>
      </ChartFrame>
      <MeasurementEntrySheet ref={sheet} />
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.xs },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  goal: { flex: 1 },
});
