import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { BarChart } from '@/components/charts/BarChart';
import { LineChart } from '@/components/charts/LineChart';
import { PeriodControl } from '@/components/charts/PeriodControl';
import type { Period } from '@/components/charts/period';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { exerciseHistory } from '@/db/repo/workouts';
import { formatNumber, formatWeight, type WeightUnit } from '@/domain/calc';
import type { MeasureType } from '@/domain/enums';
import { useLocale } from '@/lib/locale';

import { distancePoints, durationPoints, e1rmPoints, maxRepsPoints, maxWeightPoints, volumePoints, withinPeriod, type HistoryEntry, type LinePoint } from './charts-data';
import { space } from '@/theme/tokens';

type Kind = 'weight' | 'reps' | 'duration' | 'distance' | 'volume';

function formatDelta(kind: Kind, delta: number, unit: WeightUnit): string {
  const sign = delta < 0 ? '-' : '';
  const abs = Math.abs(delta);
  if (kind === 'reps' || kind === 'duration') return `${sign}${Math.round(abs)}`;
  if (kind === 'distance') return `${sign}${formatNumber(abs / 1000, 'fr', 2)} km`;
  return `${sign}${formatWeight(abs, unit)}`;
}

/** One spec chart card: headline value + delta since period start + the chart. */
function ChartCard({
  title,
  subtitle,
  points,
  kind,
  unit,
  formatValue,
  onNavigate,
}: {
  title: string;
  subtitle: string;
  points: LinePoint[];
  kind: Kind;
  unit: WeightUnit;
  formatValue: (v: number) => string;
  onNavigate: (workoutId: string) => void;
}) {
  const { t } = useTranslation();
  if (points.length === 0) {
    return (
      <Card>
        <Text variant="headline">{title}</Text>
        <Text variant="caption" tone="t3">
          {subtitle}
        </Text>
        <View style={styles.emptyChart}>
          <Text variant="caption" tone="t3">
            {t('exercises.emptyChart')}
          </Text>
        </View>
      </Card>
    );
  }
  const last = points[points.length - 1]!;
  const first = points[0]!;
  const headline = formatValue(last.v);
  const delta = points.length > 1 ? formatDelta(kind, last.v - first.v, unit) : undefined;
  const shared = { formatValue, height: 160, onSelect: (p: LinePoint) => onNavigate(p.workoutId) };
  return (
    <Card>
      <Text variant="headline">{title}</Text>
      <Text variant="caption" tone="t3">
        {subtitle}
      </Text>
      <View style={styles.headlineRow}>
        <Text variant="numLg" tabular>
          {headline}
        </Text>
        {delta ? (
          <Text variant="caption" tone={last.v - first.v >= 0 ? 't3' : 'fail'}>
            {delta}
          </Text>
        ) : null}
      </View>
      {kind === 'volume' ? <BarChart data={points as never} {...shared} /> : <LineChart data={points} {...shared} />}
    </Card>
  );
}

/** Tab Graphiques (spec 05.2 c): the five cards, period control, T-052 charts. */
export function ChartsTab({ exerciseId, measureType, unit }: { exerciseId: string; measureType: MeasureType; unit: WeightUnit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const [period, setPeriod] = useState<Period>('3M');
  const history = useMemo<HistoryEntry[]>(() => {
    try {
      return exerciseHistory(db, exerciseId, { limit: 100 }) as HistoryEntry[];
    } catch {
      return [];
    }
  }, [exerciseId]);
  const entries = useMemo(() => withinPeriod(history, period), [history, period]);
  const periodLabel = t(`periods.label.${period}`);
  const navigate = (wid: string) => router.push(`/workout/${wid}` as never);
  const dateLabel = (p: { t: number }) => format(new Date(p.t), 'd MMM', { locale: locale === 'en' ? enUS : fr });
  const weightValue = (v: number) => formatWeight(v, unit);
  const repsValue = (v: number) => String(v);
  const kmValue = (v: number) => `${formatNumber(v / 1000, 'fr', 2)} km`;

  const base = {
    unit,
    onNavigate: navigate,
  };

  if (measureType === 'duration') {
    const points = durationPoints(entries);
    return (
      <View style={styles.container}>
        <PeriodControl value={period} onChange={setPeriod} />
        <ChartCard title={t('exercises.charts.maxDuration')} subtitle={periodLabel} points={points} kind="duration" formatValue={(v) => formatNumber(v, locale, 0)} {...base} />
      </View>
    );
  }

  if (measureType === 'cardio') {
    const points = distancePoints(entries);
    return (
      <View style={styles.container}>
        <PeriodControl value={period} onChange={setPeriod} />
        <ChartCard title={t('exercises.charts.cardio')} subtitle={periodLabel} points={points} kind="distance" formatValue={kmValue} {...base} />
      </View>
    );
  }

  const volume = volumePoints(entries).map((p) => ({ ...p, label: dateLabel(p) }));
  const volumeTotal = volume.reduce((acc, p) => acc + p.v, 0);
  const volumeDelta = volume.length > 1 ? volume[volume.length - 1]!.v - volume[0]!.v : undefined;

  return (
    <View style={styles.container}>
      <PeriodControl value={period} onChange={setPeriod} />
      <ChartCard title={t('exercises.charts.e1rm')} subtitle={t('exercises.charts.e1rmSubtitle', { period: periodLabel })} points={e1rmPoints(entries)} kind="weight" formatValue={weightValue} {...base} />
      <ChartCard title={t('exercises.charts.maxWeight')} subtitle={periodLabel} points={maxWeightPoints(entries)} kind="weight" formatValue={weightValue} {...base} />
      <View>
        <Text variant="headline">{t('exercises.charts.volume')}</Text>
        <Text variant="caption" tone="t3">
          {t('exercises.charts.volumeSubtitle', { count: entries.length })}
        </Text>
        <View style={styles.headlineRow}>
          <Text variant="numLg" tabular>
            {formatWeight(volumeTotal, unit)}
          </Text>
          {volumeDelta != null ? (
            <Text variant="caption" tone="t3">
              {formatDelta('volume', volumeDelta, unit)}
            </Text>
          ) : null}
        </View>
        {volume.length > 0 ? <BarChart data={volume} formatValue={weightValue} height={160} /> : <View style={styles.emptyChart}><Text variant="caption" tone="t3">{t('exercises.emptyChart')}</Text></View>}
      </View>
      <ChartCard title={t('exercises.charts.maxReps')} subtitle={periodLabel} points={maxRepsPoints(entries)} kind="reps" formatValue={repsValue} {...base} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.md },
  headlineRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  emptyChart: { height: 80, justifyContent: 'center' },
});