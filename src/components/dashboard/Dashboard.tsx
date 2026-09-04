import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { PeriodControl } from '@/components/charts/PeriodControl';
import type { Period } from '@/components/charts/period';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DragList } from '@/components/ui/DragList';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { totals } from '@/db/repo/stats';
import { db } from '@/db/client';
import { haptics } from '@/lib/haptics';
import { useSettings, type DashboardCardId, type DashboardPeriod } from '@/store/settings';
import { space } from '@/theme/tokens';

import { CalendarCard } from './CalendarCard';
import { cardTitleKey } from './cards';
import { DurationCard } from './DurationCard';
import { MusclesCard } from './MusclesCard';
import { RecordsCard } from './RecordsCard';
import { RepsCard } from './RepsCard';
import { SessionsCard } from './SessionsCard';
import { useDashboardData } from './useDashboardData';
import { VolumeCard } from './VolumeCard';
import { WeightCard } from './WeightCard';

/** Dashboard periods per spec 06: exactly 8S · 3M · 6M · 1A · Tout — 1M lives only on the exercise Charts tab (G-066). */
const DASHBOARD_PERIODS: Period[] = ['8S', '3M', '6M', '1A', 'all'];

/**
 * Dashboard 5.3 (spec 06.3): 8 cards under one period control.
 * Long-press a card (rigid haptic) → reorder mode: long-press drag via
 * `DragList` (`spring('reorder')`) + an eye toggle to hide; hidden cards are
 * restored from the bottom row. Layout persists in
 * `settings.dashboardLayout` (MMKV, survives restarts).
 */
export function Dashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const period = useSettings((s) => s.dashboardPeriod);
  const set = useSettings((s) => s.set);
  const order = useSettings((s) => s.dashboardLayout.order);
  const hidden = useSettings((s) => s.dashboardLayout.hidden);
  const [reordering, setReordering] = useState(false);
  const data = useDashboardData(period as DashboardPeriod);

  const hasWorkouts = useMemo(() => {
    try {
      return totals(db).workouts > 0;
    } catch {
      return data.weeks.some((w) => w.sessions > 0);
    }
  }, [data]);

  const visible = useMemo(() => order.filter((id) => !hidden.includes(id)), [order, hidden]);

  const onReorder = useCallback(
    (orderedKeys: string[]) => {
      const ids = orderedKeys as DashboardCardId[];
      haptics.selection();
      set({ dashboardLayout: { order: [...ids, ...hidden.filter((h) => !ids.includes(h))], hidden } });
    },
    [hidden, set],
  );
  const hide = (id: DashboardCardId) => {
    haptics.selection();
    set({ dashboardLayout: { order, hidden: [...hidden, id] } });
  };
  const restore = (id: DashboardCardId) => {
    haptics.selection();
    set({ dashboardLayout: { order, hidden: hidden.filter((h) => h !== id) } });
  };

  const enterReorder = () => {
    haptics.rigid();
    setReordering(true);
  };

  const renderCard = (id: DashboardCardId) => {
    switch (id) {
      case 'sessions':
        return <SessionsCard weeks={data.weeks} average={data.average} />;
      case 'duration':
        return <DurationCard weeks={data.weeks} />;
      case 'volume':
        return <VolumeCard weeks={data.weeks} />;
      case 'reps':
        return <RepsCard weeks={data.weeks} />;
      case 'muscles':
        return <MusclesCard split={data.split} since={data.since} period={period as DashboardPeriod} />;
      case 'calendar':
        return <CalendarCard weeks={data.heatWeeks} />;
      case 'records':
        return <RecordsCard records={data.records} />;
      case 'weight':
        return <WeightCard points={data.weight} />;
    }
  };

  if (!hasWorkouts) {
    return (
      <View style={styles.root}>
        <EmptyState
          title={t('dashboard.empty.title')}
          illustration={null}
          cta={{ title: t('workout.startEmpty'), onPress: () => router.push('/(tabs)/(workout)/workout') }}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.sectionRow}>
        <Text variant="micro" tone="t3">
          {t('profile.dashboard')}
        </Text>
        {reordering ? (
          <Button title={t('common.done')} variant="secondary" size="sm" onPress={() => setReordering(false)} />
        ) : null}
      </View>
      <PeriodControl value={period as Period} onChange={(p) => set({ dashboardPeriod: p as DashboardPeriod })} options={DASHBOARD_PERIODS} />
      {reordering ? (
        <Text variant="caption" tone="t3">
          {t('dashboard.reorderHint')}
        </Text>
      ) : null}
      <DragList
        data={visible}
        keyExtractor={(id) => id}
        onReorder={onReorder}
        renderItem={({ item: id }) => (
          <Pressable
            accessibilityLabel={t(cardTitleKey(id))}
            delayLongPress={300}
            onLongPress={reordering ? undefined : enterReorder}
          >
            <View style={styles.cardWrap} pointerEvents={reordering ? 'box-none' : 'auto'}>
              {renderCard(id)}
              {reordering ? (
                <IconButton
                  icon="eye-off"
                  label={t('dashboard.hideCard')}
                  size={44}
                  onPress={() => hide(id)}
                  style={styles.eyeButton}
                />
              ) : null}
            </View>
          </Pressable>
        )}
      />
      {hidden.length > 0 ? (
        <View style={styles.hidden}>
          <Text variant="caption" tone="t3">
            {t('dashboard.hiddenCards')}
          </Text>
          <View style={styles.hiddenRow}>
            {hidden.map((id) => (
              <Chip key={id} label={t(cardTitleKey(id))} onPress={() => restore(id)} size="sm" />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.md },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardWrap: { gap: space.xs },
  eyeButton: { position: 'absolute', top: space.sm, right: space.sm },
  hidden: { gap: space.xs },
  hiddenRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
});
