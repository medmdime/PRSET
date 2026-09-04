import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { DonutChart } from '@/components/charts/DonutChart';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { heatLevel } from '@/components/silhouette/regions';
import { Silhouette } from '@/components/silhouette/Silhouette';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { getCatalogExercise, resolveExercise } from '@/catalog/index';
import type { Muscle } from '@/domain/enums';
import { db } from '@/db/client';
import { listCustomExercises } from '@/db/repo/exercises';
import { topExercisesForMuscle, type MuscleSplit } from '@/db/repo/stats';
import { useLocale } from '@/lib/locale';
import type { DashboardPeriod } from '@/store/settings';
import { space } from '@/theme/tokens';

import { buildMuscleOf, groupPercents } from './dashboard-data';

/** Muscle split: donut of working sets per group ↔ silhouette heatmap; tap a region for its top 3. */
export function MusclesCard({ split, since, period }: { split: MuscleSplit; since: number | null; period: DashboardPeriod }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [view, setView] = useState<'donut' | 'silhouette'>('donut');
  const [region, setRegion] = useState<Muscle | null>(null);
  const sheet = useRef<SheetHandle>(null);

  const slices = useMemo(() => groupPercents(split.byGroup), [split]);
  const donut = useMemo(
    () =>
      slices.map((s) => ({
        key: s.key,
        label: t(`muscleGroups.${s.key}`),
        value: s.value,
      })),
    [slices, t],
  );

  const heat = useMemo(() => {
    const max = Math.max(1, ...Object.values(split.byMuscle));
    const out: Partial<Record<Muscle, 0 | 1 | 2 | 3 | 4>> = {};
    for (const [m, count] of Object.entries(split.byMuscle)) out[m as Muscle] = heatLevel(count, max);
    return out;
  }, [split]);

  const regionDetail = useMemo(() => {
    if (!region) return null;
    const muscleOf = buildMuscleOf(db);
    const top = topExercisesForMuscle(db, { since: since ?? undefined, muscleOf, muscle: region, limit: 3 });
    const custom = listCustomExercises(db, { includeArchived: true });
    const names = top.map((e) => {
      const cat = getCatalogExercise(e.exerciseId);
      if (cat) return locale === 'en' ? cat.en : cat.fr;
      return resolveExercise(e.exerciseId, custom, locale)?.name ?? e.exerciseId;
    });
    const count = split.byMuscle[region] ?? 0;
    return { count, names };
  }, [region, since, split, locale]);

  const openRegion = (m: Muscle) => {
    setRegion(m);
    sheet.current?.present();
  };

  return (
    <Card>
      <ChartFrame
        title={t('dashboard.split.title')}
        subtitle={t('dashboard.split.subtitle', { period: t(`periods.${period}`) })}
        height={view === 'donut' ? 264 : 300}
      >
        <View style={styles.body}>
          <SegmentedControl
            options={[
              { key: 'donut', label: t('dashboard.split.viewDonut') },
              { key: 'silhouette', label: t('dashboard.split.viewSilhouette') },
            ]}
            value={view}
            onChange={(k) => setView(k as 'donut' | 'silhouette')}
          />
          {view === 'donut' ? (
            <>
              <DonutChart data={donut} size={200} />
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setView('silhouette')}>
                <Text variant="caption" tone="t2">
                  {t('dashboard.split.toSilhouette')}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Silhouette heat={heat} onPressRegion={openRegion} accessibilityLabel={t('dashboard.split.title')} />
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setView('donut')}>
                <Text variant="caption" tone="t2">
                  {t('dashboard.split.toDonut')}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </ChartFrame>
      <Sheet ref={sheet} title={region ? t('dashboard.split.regionTitle', { muscle: t(`muscles.${region}`), count: regionDetail?.count ?? 0 }) : undefined}>
        {regionDetail && regionDetail.names.length > 0 ? (
          <Text variant="body" tone="t2">
            {t('dashboard.split.regionTop', { list: regionDetail.names.join(', ') })}
          </Text>
        ) : null}
      </Sheet>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.sm, alignItems: 'stretch' },
});
