import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChartFrame } from '@/components/charts/ChartFrame';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { getCatalogExercise, resolveExercise } from '@/catalog/index';
import { formatNumber, formatWeight } from '@/domain/calc';
import { listCustomExercises } from '@/db/repo/exercises';
import { db } from '@/db/client';
import type { PersonalRecord } from '@/db/schema';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

function kindLabel(t: ReturnType<typeof useTranslation>['t'], kind: string, weightKg: number | null, formatW: (v: number) => string): string {
  if (kind === 'reps_at_weight' && weightKg != null) return t('records.kind.reps_at_weight', { weight: formatW(weightKg) });
  return t(`records.kind.${kind}`);
}

/** The 10 latest records with deltas; links to the all-records page (T-056). */
export function RecordsCard({ records }: { records: PersonalRecord[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const unit = useSettings((s) => s.weightUnit);
  const dateLocale = locale === 'en' ? enUS : fr;

  const rows = useMemo(() => {
    const custom = listCustomExercises(db, { includeArchived: true });
    return records.map((r) => {
      const cat = getCatalogExercise(r.exerciseId);
      const name = cat ? (locale === 'en' ? cat.en : cat.fr) : (resolveExercise(r.exerciseId, custom, locale)?.name ?? r.exerciseId);
      const isReps = r.kind === 'reps_at_weight';
      const value = isReps ? `${formatNumber(r.value, locale, 0)} reps` : formatWeight(r.value, unit, { locale });
      const delta =
        r.previousValue != null
          ? t('records.delta', { value: isReps ? formatNumber(r.value - r.previousValue, locale, 0) : formatWeight(r.value - r.previousValue, unit, { locale }) })
          : null;
      return { id: r.id, name, kind: kindLabel(t, r.kind, r.weightKg, (v) => formatWeight(v, unit, { locale })), value, delta, date: format(new Date(r.achievedAt), 'd MMM', { locale: dateLocale }) };
    });
  }, [records, locale, unit, t, dateLocale]);

  return (
    <Card>
      <ChartFrame title={t('dashboard.records.title')} empty={rows.length === 0} height={rows.length === 0 ? 120 : 20 * rows.length + 40}>
        <View style={styles.body}>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push('/profile/records' as never)}>
            <Text variant="caption" tone="t2">
              {t('dashboard.allRecords')}
            </Text>
          </Pressable>
          {rows.map((r) => (
            <View key={r.id} style={styles.row}>
              <View style={styles.main}>
                <Text variant="body" numberOfLines={1}>
                  {r.name}
                </Text>
                <Text variant="caption" tone="t3">
                  {`${r.kind} · ${r.date}`}
                </Text>
              </View>
              <Text variant="num" tabular>
                {r.value}
              </Text>
              {r.delta ? (
                <Text variant="caption" tone="success">
                  {r.delta}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      </ChartFrame>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 56 },
  main: { flex: 1, gap: 2 },
});
