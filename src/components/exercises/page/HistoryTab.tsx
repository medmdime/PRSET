import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Text } from '@/components/ui/Text';
import { RecordBadge } from '@/components/records/RecordBadge';
import { db } from '@/db/client';
import { exerciseHistory } from '@/db/repo/workouts';
import type { Workout, WorkoutSet } from '@/db/schema';
import { formatChrono, formatNumber, kgToUnit, type WeightUnit } from '@/domain/calc';
import type { MeasureType } from '@/domain/enums';
import { useLocale } from '@/lib/locale';
import { space } from '@/theme/tokens';

const PAGE = 20;

function cellsFor(s: WorkoutSet, measureType: MeasureType, unit: WeightUnit, locale: 'fr' | 'en'): { label: string; cell: string }[] {
  const kg = s.weightKg != null ? formatNumber(kgToUnit(s.weightKg, unit), locale, 2) : '—';
  const reps = s.reps != null ? String(s.reps) : '—';
  const time = s.durationS != null ? formatChrono(s.durationS) : '—';
  const km = s.distanceM != null ? formatNumber(s.distanceM / 1000, locale, 2) : '—';
  if (measureType === 'duration') return [{ label: 'time', cell: time }];
  if (measureType === 'cardio') return [
    { label: 'km', cell: km },
    { label: 'time', cell: time },
  ];
  return [
    { label: 'kg', cell: kg },
    { label: 'reps', cell: reps },
  ];
}

function headerLabels(measureType: MeasureType, unit: WeightUnit, t: (k: string) => string): string[] {
  if (measureType === 'duration') return [t('workout.columns.time')];
  if (measureType === 'cardio') return [t('workout.columns.km'), t('workout.columns.time')];
  // G-067: the weight column follows the user's unit (LB while unit = lb).
  return [t(unit === 'lb' ? 'workout.columns.lb' : 'workout.columns.kg'), t('workout.columns.reps')];
}

/** Tab Historique (spec 05.2 b): paginated 20, column header, 🏆 on record sets. */
export function HistoryTab({ exerciseId, measureType, unit }: { exerciseId: string; measureType: MeasureType; unit: WeightUnit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const [entries, setEntries] = useState<{ workout: Workout; sets: WorkoutSet[] }[]>(() => {
    try {
      return exerciseHistory(db, exerciseId, { limit: PAGE });
    } catch {
      return [];
    }
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const hasMore = entries.length === PAGE;
  const before = entries.length > 0 ? entries[entries.length - 1]!.workout.startedAt : null;

  const loadMore = () => {
    if (loadingMore || !hasMore || before == null) return;
    setLoadingMore(true);
    let page: { workout: Workout; sets: WorkoutSet[] }[] = [];
    try {
      page = exerciseHistory(db, exerciseId, { limit: PAGE, before });
    } catch {
      page = [];
    }
    setEntries((prev) => [...prev, ...page.filter((e) => !prev.some((p) => p.workout.id === e.workout.id))]);
    setLoadingMore(false);
  };

  if (entries.length === 0) {
    return (
      <EmptyState
        title={t('exercises.page.emptyHistory.title')}
        body={t('exercises.emptyChart')}
        cta={{ title: t('workout.startEmpty'), onPress: () => router.push('/(tabs)/(workout)/workout') }}
      />
    );
  }

  const labels = headerLabels(measureType, unit, t);

  return (
    <View style={styles.container}>
      {entries.map((h) => (
        <Pressable key={h.workout.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/workout/[id]', params: { id: h.workout.id } })}>
          <Card style={styles.card}>
            <Text variant="headline">{h.workout.title}</Text>
            <Text variant="caption" tone="t3">
              {format(new Date(h.workout.startedAt), 'EEE d MMM', { locale: locale === 'en' ? enUS : fr })}
            </Text>
            <View style={styles.row}>
              <Text variant="micro" tone="t3" style={styles.col}>
                {t('workout.columns.set')}
              </Text>
              {labels.map((l) => (
                <Text key={l} variant="micro" tone="t3" style={styles.col}>
                  {l}
                </Text>
              ))}
              <Text variant="micro" tone="t3" style={styles.col}>
                {t('workout.columns.rpe')}
              </Text>
              <View style={styles.col} />
            </View>
            {h.sets.map((s, idx) => (
              <View key={s.id} style={styles.row}>
                <Text variant="caption" style={styles.col}>
                  {s.setType === 'N' ? String(idx + 1) : t(`setTypes.short.${s.setType}`)}
                </Text>
                {cellsFor(s, measureType, unit, locale).map((c) => (
                  <Text key={c.label} variant="caption" tabular style={styles.col}>
                    {c.cell}
                  </Text>
                ))}
                <Text
                  variant="caption"
                  tabular
                  style={styles.col}
                  accessibilityLabel={s.rpe != null ? `${t('workout.columns.rpe')} ${s.rpe}` : undefined}
                >
                  {s.rpe != null ? String(s.rpe) : '—'}
                </Text>
                <View style={styles.colRecord}>{s.prFlags && (s.prFlags as unknown as string[]).length > 0 ? <RecordBadge size={22} /> : null}</View>
              </View>
            ))}
          </Card>
        </Pressable>
      ))}
      {hasMore ? <Button title={t('common.loadMore')} variant="ghost" size="md" onPress={loadMore} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.md },
  card: { gap: space.s6 },
  row: { flexDirection: 'row', alignItems: 'center' },
  col: { flex: 1, textAlign: 'left' },
  colRecord: { flex: 1, alignItems: 'flex-start', justifyContent: 'center' },
});