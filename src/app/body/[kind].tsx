import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { and, eq, isNull } from 'drizzle-orm';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { GoalSheet, type GoalSheetHandle } from '@/components/body/GoalSheet';
import { HistoryRow } from '@/components/body/HistoryRow';
import { MeasurementEntrySheet, type MeasurementEntrySheetHandle } from '@/components/body/MeasurementEntrySheet';
import { displayValue, isGoalReached, isTowardGoal } from '@/components/body/format';
import { LineChart } from '@/components/charts/LineChart';
import { PeriodControl } from '@/components/charts/PeriodControl';
import { periodStart, type Period } from '@/components/charts/period';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { deleteMeasurement, restoreMeasurement } from '@/db/repo/measurements';
import { bodyMeasurements, type BodyMeasurement } from '@/db/schema';
import { formatNumber, kgToUnit, cmToUnit } from '@/domain/calc';
import { MEASUREMENT_KINDS, type MeasurementKind } from '@/domain/enums';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

const isKind = (v: string): v is MeasurementKind => (MEASUREMENT_KINDS as readonly string[]).includes(v);

/** Periods on the body detail (spec 07 B3): 1M · 3M · 6M · 1A · Tout — 8S lives only on the dashboard (G-066). */
const BODY_PERIODS: Period[] = ['1M', '3M', '6M', '1A', 'all'];

function signedDisplay(deltaCanonical: number, kind: MeasurementKind, weightUnit: 'kg' | 'lb', lengthUnit: 'cm' | 'in', locale: 'fr' | 'en'): string {
  const sign = deltaCanonical >= 0 ? '+' : '';
  if (kind === 'weight') return `${sign}${formatNumber(kgToUnit(deltaCanonical, weightUnit), locale, 1)} ${weightUnit}`;
  if (kind === 'bodyfat') return `${sign}${formatNumber(deltaCanonical, locale, 1)} %`;
  return `${sign}${formatNumber(cmToUnit(deltaCanonical, lengthUnit), locale, 1)} ${lengthUnit}`;
}

/** B3 measurement detail (spec 07.3): curve, goal, history with swipe-delete + undo. */
export default function BodyDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useLocale();
  const params = useLocalSearchParams<{ kind: string }>();
  const rawKind = params.kind ?? '';
  const weightUnit = useSettings((s) => s.weightUnit);
  const lengthUnit = useSettings((s) => s.lengthUnit);
  const weightGoalKg = useSettings((s) => s.weightGoalKg);
  const measurementGoals = useSettings((s) => s.measurementGoals);
  const [period, setPeriod] = useState<Period>('3M');
  const entryRef = useRef<MeasurementEntrySheetHandle>(null);
  const goalRef = useRef<GoalSheetHandle>(null);

  const units = { weightUnit, lengthUnit };
  const dateLocale = locale === 'en' ? enUS : fr;

  if (!isKind(rawKind)) {
    return (
      <>
        <Stack.Screen options={{ title: t('common.error') }} />
        <Screen>
          <EmptyState title={t('common.error')} cta={{ title: t('common.back'), onPress: () => router.back() }} />
        </Screen>
      </>
    );
  }
  const kind: MeasurementKind = rawKind;

  return <BodyDetail kind={kind} period={period} onPeriod={setPeriod} units={units} dateLocale={dateLocale} weightGoalKg={weightGoalKg} measurementGoals={measurementGoals} entryRef={entryRef} goalRef={goalRef} />;
}

function BodyDetail({
  kind,
  period,
  onPeriod,
  units,
  dateLocale,
  weightGoalKg,
  measurementGoals,
  entryRef,
  goalRef,
}: {
  kind: MeasurementKind;
  period: Period;
  onPeriod: (p: Period) => void;
  units: { weightUnit: 'kg' | 'lb'; lengthUnit: 'cm' | 'in' };
  dateLocale: typeof fr;
  weightGoalKg: number | null;
  measurementGoals: Partial<Record<MeasurementKind, number>>;
  entryRef: React.RefObject<MeasurementEntrySheetHandle | null>;
  goalRef: React.RefObject<GoalSheetHandle | null>;
}) {
  const { t } = useTranslation();
  const locale = useLocale();

  const { data } = useLiveQuery(db.select().from(bodyMeasurements).where(and(eq(bodyMeasurements.kind, kind), isNull(bodyMeasurements.deletedAt))));
  const loading = data == null;
  const all = useMemo(() => [...((data ?? []) as BodyMeasurement[])].sort((a, b) => a.measuredAt - b.measuredAt), [data]);
  const since = periodStart(period);
  const entries = since == null ? all : all.filter((m) => m.measuredAt >= since);

  const goal = kind === 'weight' ? weightGoalKg : (measurementGoals[kind] ?? null);
  const latest = entries.length ? entries[entries.length - 1] : undefined;
  const first = entries.length ? entries[0] : undefined;
  const periodDelta = latest && first && entries.length > 1 ? latest.value - first.value : null;
  const remaining = goal != null && latest ? goal - latest.value : null;
  const reached = isGoalReached(first?.value, latest?.value, goal);
  const chartMin = entries.length ? displayValue(kind, Math.min(...entries.map((m) => m.value)), units, locale).text : '';
  const chartMax = entries.length ? displayValue(kind, Math.max(...entries.map((m) => m.value)), units, locale).text : '';

  const dateLabel = (ms: number) => {
    const d = new Date(ms);
    return d.getFullYear() === new Date().getFullYear() ? format(d, 'd MMM', { locale: dateLocale }) : format(d, 'd MMM yyyy', { locale: dateLocale });
  };

  const onDelete = (id: string) => {
    deleteMeasurement(db, id);
    haptics.rigid();
    showToast({ message: t('body.detail.deleted'), action: { label: t('common.undo'), onPress: () => restoreMeasurement(db, id) } });
  };

  const newestFirst = [...entries].reverse();

  return (
    <>
    {/* H-013: native header carries the kind title + add button. */}
    <Stack.Screen
      options={{
        title: t(`body.kinds.${kind}`),
        headerRight: () => <IconButton icon="plus" label={t('body.addMeasurement')} size={36} variant="header" onPress={() => entryRef.current?.open({ kind })} />,
      }}
    />
    <Screen>
      <PeriodControl value={period} onChange={onPeriod} options={BODY_PERIODS} />
      <Card>
        <View style={styles.headlineRow}>
          <Text variant="numLg" tabular>
            {latest ? displayValue(kind, latest.value, units, locale).text : t('body.noValue')}
          </Text>
          {periodDelta != null ? (
            <Text variant="caption" tone="t3">
              {t('body.detail.deltaPeriod', { delta: signedDisplay(periodDelta, kind, units.weightUnit, units.lengthUnit, locale) })}
            </Text>
          ) : null}
        </View>
        {loading ? (
          <Skeleton height={220} radius={12} />
        ) : entries.length >= 2 ? (
          <>
            <View accessible accessibilityLabel={t('body.detail.chartA11y', { count: entries.length, min: chartMin, max: chartMax })} style={styles.chart}>
              <LineChart
                data={entries.map((m) => ({ t: m.measuredAt, v: m.value }))}
                height={220}
                showMovingAverage={kind === 'weight'}
                goal={goal ?? undefined}
                formatValue={(v) => displayValue(kind, v, units, locale).text}
              />
            </View>
            {kind === 'weight' ? (
              <Text variant="caption" tone="t3">
                {t('body.detail.ma7')}
              </Text>
            ) : null}
          </>
        ) : (
          <EmptyState title={t('body.detail.emptyTitle')} body={t('body.detail.emptyBody')} cta={{ title: t('body.emptyCtaKind'), onPress: () => entryRef.current?.open({ kind }) }} />
        )}
      </Card>
      <View style={styles.goalRow}>
        <View style={styles.goalText}>
          {goal != null ? (
            <>
              <Text variant="bodySm">{t('body.goal.current', { value: displayValue(kind, goal, units, locale).text })}</Text>
              {reached ? (
                <Text variant="caption" tone="success">
                  {t('body.goal.reached')}
                </Text>
              ) : remaining != null ? (
                <Text variant="caption" tone="t3">
                  {t('body.goal.remaining', { delta: signedDisplay(remaining, kind, units.weightUnit, units.lengthUnit, locale) })}
                </Text>
              ) : null}
            </>
          ) : (
            <Text variant="bodySm">{t('body.goal.set')}</Text>
          )}
        </View>
        <Button title={goal != null ? t('body.goal.edit') : t('body.goal.set')} variant="ghost" size="sm" onPress={() => goalRef.current?.open(kind)} />
      </View>
      <Text variant="micro" tone="t3">
        {t('body.detail.history')}
      </Text>
      {newestFirst.map((m, i) => {
        const older = newestFirst[i + 1];
        const d = older ? m.value - older.value : null;
        const valueText = displayValue(kind, m.value, units, locale).text;
        const deltaText = d == null ? null : signedDisplay(d, kind, units.weightUnit, units.lengthUnit, locale);
        return (
          <HistoryRow
            key={m.id}
            dateLabel={dateLabel(m.measuredAt)}
            valueText={valueText}
            deltaText={deltaText}
            deltaSuccess={older != null && d != null ? isTowardGoal(older.value, m.value, goal) : false}
            note={m.note}
            photoUri={m.photoUri}
            a11yLabel={t('body.detail.rowA11y', { date: dateLabel(m.measuredAt), value: valueText, delta: deltaText ?? '' })}
            onEdit={() => entryRef.current?.open({ kind, measurement: m })}
            onDelete={() => onDelete(m.id)}
          />
        );
      })}
      <MeasurementEntrySheet ref={entryRef} />
      <GoalSheet ref={goalRef} />
    </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  headlineRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm, flexWrap: 'wrap' },
  chart: { height: 220 },
  goalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, gap: space.sm },
  goalText: { flex: 1, gap: space.xxs },
});
