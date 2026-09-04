import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { BarChart } from '@/components/charts/BarChart';
import { LineChart } from '@/components/charts/LineChart';
import type { Period } from '@/components/charts/period';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { exerciseHistory } from '@/db/repo/workouts';
import { formatNumber, formatWeight, type WeightUnit } from '@/domain/calc';
import type { MeasureType } from '@/domain/enums';
import { useLocale } from '@/lib/locale';

import { chartHeadline, distancePoints, durationPoints, e1rmPoints, maxRepsPoints, maxWeightPoints, oldestFirst, pacePoints, volumePoints, withinPeriod, type HistoryEntry, type LinePoint } from './charts-data';
import { space } from '@/theme/tokens';

type Kind = 'weight' | 'reps' | 'duration' | 'distance' | 'pace';

/** Periods offered on the exercise charts (spec 05.2 §Charts): everything is free. */
const CHART_PERIODS: Period[] = ['1M', '3M', '6M', '1A', 'all'];

function ChartPeriodControl({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const { t } = useTranslation();
  return (
    <SegmentedControl
      options={CHART_PERIODS.map((p) => ({ key: p, label: t(`periods.${p}`) }))}
      value={value}
      onChange={(k) => onChange(k as Period)}
    />
  );
}

/** "5:24 /km" for a pace in min/km. */
function formatPace(minPerKm: number): string {
  if (!(minPerKm > 0)) return '—';
  const m = Math.floor(minPerKm);
  let s = Math.round((minPerKm - m) * 60);
  let mm = m;
  if (s === 60) {
    s = 0;
    mm += 1;
  }
  return `${mm}:${String(s).padStart(2, '0')} /km`;
}

function formatDelta(kind: Kind, delta: number, unit: WeightUnit): string {
  const sign = delta < 0 ? '-' : '+';
  const abs = Math.abs(delta);
  if (kind === 'reps' || kind === 'duration') return `${sign}${Math.round(abs)}`;
  if (kind === 'distance') return `${sign}${formatNumber(abs / 1000, 'fr', 2)} km`;
  if (kind === 'pace') return `${sign}${formatPace(abs)}`;
  return `${sign}${formatWeight(abs, unit)}`;
}

/** Headline row shared by every chart card: current value · delta (success/fail) · previous best + date. */
function Headline({ value, delta, prevBest }: { value: string; delta?: { text: string; positive: boolean }; prevBest?: string }) {
  return (
    <View style={styles.headlineRow}>
      <Text variant="numLg" tabular>
        {value}
      </Text>
      {delta ? (
        <Text variant="caption" tone={delta.positive ? 'success' : 'fail'}>
          {delta.text}
        </Text>
      ) : null}
      {prevBest ? (
        <Text variant="caption" tone="t3">
          {prevBest}
        </Text>
      ) : null}
    </View>
  );
}

/** One spec chart card: headline value + delta since period start + previous best + the chart. */
function ChartCard({
  title,
  subtitle,
  points,
  kind,
  unit,
  formatValue,
  seeWorkoutLabel,
  onSeeWorkout,
}: {
  title: string;
  subtitle: string;
  points: LinePoint[];
  kind: Kind;
  unit: WeightUnit;
  formatValue: (v: number) => string;
  seeWorkoutLabel: string;
  onSeeWorkout: (workoutId: string) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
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
  // G-067: current = the most recent point (right end), delta = current −
  // earliest point of the period, tone by sign.
  const head = chartHeadline(points)!;
  const ordered = oldestFirst(points);
  const headline = formatValue(head.current.v);
  const delta = points.length > 1 ? { text: formatDelta(kind, head.delta, unit), positive: head.delta >= 0 } : undefined;
  const prevBest = points.length > 1 ? `${formatValue(head.previous.v)} · ${format(new Date(head.previous.t), 'd MMM', { locale: locale === 'en' ? enUS : fr })}` : undefined;
  return (
    <Card accessibilityLabel={t('exercises.charts.a11ySummary', { title, value: headline, delta: delta?.text ?? '—', period: subtitle })}>
      <Text variant="headline">{title}</Text>
      <Text variant="caption" tone="t3">
        {subtitle}
      </Text>
      <Headline value={headline} delta={delta} prevBest={prevBest} />
      <LineChart data={ordered} formatValue={formatValue} height={160} seeWorkoutLabel={seeWorkoutLabel} onSelect={(p: LinePoint) => onSeeWorkout(p.workoutId)} />
    </Card>
  );
}

/** Tab Graphiques (spec 05.2 c): the five cards, period control, T-052 charts. */
export function ChartsTab({ exerciseId, measureType, unit }: { exerciseId: string; measureType: MeasureType; unit: WeightUnit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const [period, setPeriod] = useState<Period>('3M');
  const [cardioMode, setCardioMode] = useState<'distance' | 'pace'>('distance');
  const history = useMemo<HistoryEntry[]>(() => {
    try {
      return exerciseHistory(db, exerciseId, { limit: 100 }) as HistoryEntry[];
    } catch {
      return [];
    }
  }, [exerciseId]);
  const entries = useMemo(() => withinPeriod(history, period), [history, period]);
  const periodLabel = t(`periods.label.${period}`);
  const seeWorkoutLabel = t('exercises.charts.seeWorkout');
  const navigate = (wid: string) => router.push({ pathname: '/workout/[id]', params: { id: wid } });
  const dateLabel = (p: { t: number }) => format(new Date(p.t), 'd MMM', { locale: locale === 'en' ? enUS : fr });
  const weightValue = (v: number) => formatWeight(v, unit);
  const repsValue = (v: number) => String(v);
  const kmValue = (v: number) => `${formatNumber(v / 1000, 'fr', 2)} km`;
  const volumeValue = (v: number) => formatWeight(v, unit, { tonnes: true, locale });

  const base = {
    unit,
    seeWorkoutLabel,
    onSeeWorkout: navigate,
  };

  if (measureType === 'duration') {
    const points = durationPoints(entries);
    return (
      <View style={styles.container}>
        <ChartPeriodControl value={period} onChange={setPeriod} />
        <ChartCard title={t('exercises.charts.maxDuration')} subtitle={periodLabel} points={points} kind="duration" formatValue={(v) => formatNumber(v, locale, 0)} {...base} />
      </View>
    );
  }

  if (measureType === 'cardio') {
    const isPace = cardioMode === 'pace';
    const points = isPace ? pacePoints(entries) : distancePoints(entries);
    return (
      <View style={styles.container}>
        <ChartPeriodControl value={period} onChange={setPeriod} />
        <SegmentedControl
          options={[
            { key: 'distance', label: t('exercises.charts.distance') },
            { key: 'pace', label: t('exercises.charts.pace') },
          ]}
          value={cardioMode}
          onChange={(k) => setCardioMode(k as 'distance' | 'pace')}
        />
        <ChartCard
          title={t('exercises.charts.cardio')}
          subtitle={periodLabel}
          points={points}
          kind={isPace ? 'pace' : 'distance'}
          formatValue={isPace ? formatPace : kmValue}
          {...base}
        />
      </View>
    );
  }

  // G-067: chronological so first = earliest point, last = most recent.
  const volume = oldestFirst(volumePoints(entries)).map((p) => ({ ...p, label: dateLabel(p) }));
  const volumeTotal = volume.reduce((acc, p) => acc + p.v, 0);
  const volumeFirst = volume[0];
  const volumeLast = volume[volume.length - 1];
  const volumeDiff = volume.length > 1 && volumeFirst && volumeLast ? volumeLast.v - volumeFirst.v : undefined;
  const volumeSubtitle = t('exercises.charts.volumeSubtitle', { count: entries.length });

  return (
    <View style={styles.container}>
      <ChartPeriodControl value={period} onChange={setPeriod} />
      <ChartCard title={t('exercises.charts.maxWeight')} subtitle={periodLabel} points={maxWeightPoints(entries)} kind="weight" formatValue={weightValue} {...base} />
      <ChartCard title={t('exercises.charts.e1rm')} subtitle={t('exercises.charts.e1rmSubtitle', { period: periodLabel })} points={e1rmPoints(entries)} kind="weight" formatValue={weightValue} {...base} />
      <Card
        accessibilityLabel={t('exercises.charts.a11ySummary', {
          title: t('exercises.charts.volume'),
          value: volumeValue(volumeTotal),
          delta: volumeDiff != null ? formatDelta('weight', volumeDiff, unit) : '—',
          period: volumeSubtitle,
        })}
      >
        <Text variant="headline">{t('exercises.charts.volume')}</Text>
        <Text variant="caption" tone="t3">
          {volumeSubtitle}
        </Text>
        <Headline
          value={volumeValue(volumeTotal)}
          delta={volumeDiff != null ? { text: formatDelta('weight', volumeDiff, unit), positive: volumeDiff >= 0 } : undefined}
          prevBest={volume.length > 1 && volumeFirst ? `${volumeValue(volumeFirst.v)} · ${volumeFirst.label}` : undefined}
        />
        {volume.length > 0 ? (
          <BarChart data={volume} formatValue={volumeValue} height={160} seeWorkoutLabel={seeWorkoutLabel} onSelect={(d) => navigate(d.workoutId)} />
        ) : (
          <View style={styles.emptyChart}>
            <Text variant="caption" tone="t3">
              {t('exercises.emptyChart')}
            </Text>
          </View>
        )}
      </Card>
      <ChartCard title={t('exercises.charts.maxReps')} subtitle={periodLabel} points={maxRepsPoints(entries)} kind="reps" formatValue={repsValue} {...base} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.md },
  headlineRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  emptyChart: { height: 80, justifyContent: 'center' },
});