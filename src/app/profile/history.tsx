import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { Swipeable } from 'react-native-gesture-handler';

import { useHistorySections, type RoutineFilter } from '@/components/profile/use-history-sections';
import { WorkoutCard } from '@/components/home/WorkoutCard';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { LogPastWorkoutSheet, type LogPastWorkoutSheetHandle } from '@/components/workout/LogPastWorkoutSheet';
import { db } from '@/db/client';
import { listRoutines } from '@/db/repo/routines';
import { deleteWorkout } from '@/db/repo/workouts';
import { formatWeight } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space } from '@/theme/tokens';

function capitalize(s: string): string {
  return s.length > 0 ? s[0]!.toUpperCase() + s.slice(1) : s;
}

/** Historique 5.5 (spec 06.5): search + routine filter, month sections, log past. */
export default function HistoryScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const dateLocale = locale === 'en' ? enUS : fr;
  const router = useRouter();
  const { c } = useTheme();
  const weightUnit = useSettings((s) => s.weightUnit);
  const [rawQuery, setRawQuery] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RoutineFilter>({ kind: 'all' });
  const filterSheet = useRef<SheetHandle>(null);
  const pastSheet = useRef<LogPastWorkoutSheetHandle>(null);
  const routines = useMemo(() => {
    try {
      return listRoutines(db);
    } catch {
      return [];
    }
  }, []);

  // This one hits SQLite — debounce 300 ms.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(rawQuery), 300);
    return () => clearTimeout(timer);
  }, [rawQuery]);

  const { sections, isReady, isFiltering, loadMore } = useHistorySections(query, filter);
  const filterLabel =
    filter.kind === 'all'
      ? t('history.filterAll')
      : filter.kind === 'none'
        ? t('history.filterNone')
        : t('history.filterRoutine', { title: routines.find((r) => r.id === filter.id)?.title ?? '' });

  // Swipe left reveals Supprimer; the tap confirms (workout.delete.*) then soft-deletes (G-039).
  const askDeleteWorkout = (id: string) => {
    void confirm({
      title: t('workout.delete.title'),
      body: t('workout.delete.body'),
      confirmLabel: t('workout.delete.confirm'),
      cancelLabel: t('common.cancel'),
      destructive: true,
    }).then((ok) => {
      if (ok) deleteWorkout(db, id);
    });
  };

  return (
    <Screen title={t('history.title')} fixed>
      <View style={styles.header}>
        <Field value={rawQuery} onChangeText={setRawQuery} placeholder={t('history.searchPlaceholder')} accessibilityLabel={t('history.searchPlaceholder')} />
        <Chip label={filterLabel} onPress={() => filterSheet.current?.present()} />
      </View>
      {!isReady ? (
        <EmptyState title={t('common.loading')} />
      ) : sections.length === 0 ? (
        <EmptyState title={isFiltering && query ? t('history.emptySearch', { query }) : t('history.empty')} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled
          contentContainerStyle={styles.list}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text variant="micro" tone="t2">
                {t('history.monthHeader', {
                  month: capitalize(format(new Date(`${section.month}-02T12:00:00`), 'MMMM yyyy', { locale: dateLocale })),
                  count: section.count,
                  volume: formatWeight(section.volumeKg, weightUnit, { tonnes: true, locale }),
                })}
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <Swipeable
              overshootRight={false}
              renderRightActions={() => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.delete')}
                  onPress={() => askDeleteWorkout(item.id)}
                  style={[styles.deleteAction, { backgroundColor: c.fail }]}
                >
                  <Text variant="button" tone="t1">
                    {t('common.delete')}
                  </Text>
                </Pressable>
              )}
            >
              <WorkoutCard workout={item} compact />
            </Swipeable>
          )}
        />
      )}
      <View style={styles.footer}>
        <Button title={t('history.logPast')} variant="secondary" size="md" onPress={() => pastSheet.current?.open()} />
        <Button title={t('common.back')} variant="ghost" size="sm" onPress={() => router.back()} />
      </View>
      <Sheet ref={filterSheet} snapPoints={['50%']} title={t('history.filterAll')}>
        <View style={styles.routines}>
          <Chip label={t('history.allRoutines')} selected={filter.kind === 'all'} onPress={() => { setFilter({ kind: 'all' }); filterSheet.current?.dismiss(); }} />
          <Chip label={t('history.filterNone')} selected={filter.kind === 'none'} onPress={() => { setFilter({ kind: 'none' }); filterSheet.current?.dismiss(); }} />
          {routines.map((r) => (
            <Chip
              key={r.id}
              label={r.title}
              selected={filter.kind === 'one' && filter.id === r.id}
              onPress={() => { setFilter({ kind: 'one', id: r.id }); filterSheet.current?.dismiss(); }}
            />
          ))}
        </View>
      </Sheet>
      <LogPastWorkoutSheet ref={pastSheet} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.sm, paddingHorizontal: screenMargin },
  list: { gap: space.sm, paddingHorizontal: screenMargin, paddingBottom: space.xl },
  sectionHeader: { paddingVertical: space.xs },
  footer: { gap: space.sm, paddingHorizontal: screenMargin, paddingTop: space.sm },
  routines: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  deleteAction: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.md, minWidth: 88, minHeight: 72 },
});
