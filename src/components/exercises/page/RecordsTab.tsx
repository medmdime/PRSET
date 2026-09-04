import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { getBests, maxRepsOf, repsByWeightTable } from '@/db/repo/records';
import { formatWeight, type WeightUnit } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { space } from '@/theme/tokens';

/** Tab Records (spec 05.2 d): best cards + reps-per-weight-tier table with dates. */
export function RecordsTab({ exerciseId, unit }: { exerciseId: string; unit: WeightUnit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const bests = getBests(db, exerciseId);
  const maxReps = maxRepsOf(db, exerciseId);
  const table = repsByWeightTable(db, exerciseId);
  const dateFmt = (ts: number) => format(new Date(ts), 'd MMM yyyy', { locale: locale === 'en' ? enUS : fr });

  const cards = [
    { label: t('exercises.records.maxWeight'), value: bests.maxWeightKg != null ? formatWeight(bests.maxWeightKg, unit) : '—' },
    { label: t('exercises.records.e1rm'), value: bests.e1rmKg != null ? formatWeight(bests.e1rmKg, unit) : '—' },
    { label: t('exercises.records.sessionVolume'), value: bests.sessionVolumeKg != null ? formatWeight(bests.sessionVolumeKg, unit) : '—' },
    { label: t('exercises.records.maxReps'), value: maxReps ? String(maxReps.reps) : '—' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {cards.map((c) => (
          <Card key={c.label} style={styles.card}>
            <Text variant="micro" tone="t3">
              {c.label}
            </Text>
            <Text variant="numLg" tabular>
              {c.value}
            </Text>
          </Card>
        ))}
      </View>
      <Card>
        <Text variant="headline">{t('exercises.records.tableTitle')}</Text>
        <View style={styles.row}>
          <Text variant="micro" tone="t3" style={styles.col}>
            {t('exercises.records.colReps')}
          </Text>
          <Text variant="micro" tone="t3" style={styles.col}>
            {t('exercises.records.colWeight')}
          </Text>
          <Text variant="micro" tone="t3" style={styles.col}>
            {t('exercises.records.colDate')}
          </Text>
        </View>
        {table.length === 0 ? (
          <Text variant="caption" tone="t3">
            {t('exercises.records.empty')}
          </Text>
        ) : (
          table.map((r) => (
            <Pressable key={r.reps} accessibilityRole="button" onPress={() => router.push({ pathname: '/workout/[id]', params: { id: r.workoutId } })} style={styles.row}>
              <Text variant="caption" style={styles.col}>
                {r.reps === 13 ? t('records.tier13Plus') : String(r.reps)}
              </Text>
              <Text variant="caption" tabular style={styles.col}>
                {formatWeight(r.weightKg, unit)}
              </Text>
              <Text variant="caption" tone="t3" style={styles.col}>
                {dateFmt(r.date)}
              </Text>
            </Pressable>
          ))
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  card: { flexBasis: '47%', flexGrow: 1, gap: space.xs },
  row: { flexDirection: 'row', paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  col: { flex: 1, textAlign: 'left' },
});