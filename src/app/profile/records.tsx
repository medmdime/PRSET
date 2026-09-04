import { desc } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';

import { RecordExerciseSheet, RecordKindSheet, type RecordFilterHandle } from '@/components/records/RecordFilterSheets';
import { RecordRow } from '@/components/records/RecordRow';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { db } from '@/db/client';
import { personalRecords, type PersonalRecord } from '@/db/schema';
import type { PrKind } from '@/domain/enums';
import { useExerciseIndex } from '@/hooks/use-exercise-index';
import { useLocale } from '@/lib/locale';
import { screenMargin, space } from '@/theme/tokens';

type Sort = 'date' | 'value';

const RECORDS_PAGE = 50;

function sortRows(rows: PersonalRecord[], sort: Sort): PersonalRecord[] {
  if (sort === 'date') return [...rows].sort((a, b) => b.achievedAt - a.achievedAt);
  const byValue = (a: PersonalRecord, b: PersonalRecord) => b.value - a.value || b.achievedAt - a.achievedAt;
  return [...rows.filter((r) => r.kind !== 'reps_at_weight').sort(byValue), ...rows.filter((r) => r.kind === 'reps_at_weight').sort(byValue)];
}

/** All current records, filterable by exercise and kind, sortable by date or value (T-056). */
export default function AllRecordsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useLocale();
  const { index } = useExerciseIndex();
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [kind, setKind] = useState<PrKind | null>(null);
  const [sort, setSort] = useState<Sort>('date');
  const [limit, setLimit] = useState(RECORDS_PAGE);
  const exerciseSheet = useRef<RecordFilterHandle>(null);
  const kindSheet = useRef<RecordFilterHandle>(null);

  const { data } = useLiveQuery(db.select().from(personalRecords).orderBy(desc(personalRecords.achievedAt)));
  const all = useMemo(() => [...((data ?? []) as PersonalRecord[])], [data]);
  const indexById = useMemo(() => {
    const m = new Map<string, string>();
    for (const v of index) m.set(v.id, v.name);
    return m;
  }, [index]);
  const names = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of all) m.set(r.exerciseId, indexById.get(r.exerciseId) ?? r.exerciseId);
    return m;
  }, [all, indexById]);
  const exercises = useMemo(
    () => [...names.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, locale)),
    [names, locale],
  );
  const rows = useMemo(() => {
    const kept = all.filter((r) => (exerciseId == null || r.exerciseId === exerciseId) && (kind == null || r.kind === kind));
    return sortRows(kept, sort);
  }, [all, exerciseId, kind, sort]);
  const visible = useMemo(() => rows.slice(0, limit), [rows, limit]);

  const exerciseName = exerciseId != null ? (names.get(exerciseId) ?? exerciseId) : null;
  const kindLabel = kind == null ? null : kind === 'reps_at_weight' ? t('records.kind.reps') : t(`records.kind.${kind}`);

  const renderItem = useCallback(
    ({ item }: { item: PersonalRecord }) => (
      <RecordRow record={item} exerciseName={names.get(item.exerciseId) ?? item.exerciseId} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: item.workoutId } })} />
    ),
    [names, router],
  );

  return (
    <Screen title={t('profile.records')} back fixed>
      <View style={styles.chips}>
        <Chip
          label={exerciseName ? t('records.filterExerciseNamed', { name: exerciseName }) : t('records.filterExerciseAll')}
          selected={exerciseId != null}
          onPress={() => exerciseSheet.current?.present()}
        />
        <Chip label={kindLabel ?? t('records.filterKindAll')} selected={kind != null} onPress={() => kindSheet.current?.present()} />
        <Chip
          label={t(sort === 'date' ? 'records.sortDate' : 'records.sortValue')}
          onPress={() => setSort((s) => (s === 'date' ? 'value' : 'date'))}
        />
      </View>
      <FlatList
        data={visible}
        keyExtractor={(r) => r.id}
        renderItem={renderItem}
        initialNumToRender={15}
        windowSize={7}
        removeClippedSubviews
        ListEmptyComponent={<EmptyState title={t('records.empty')} />}
        contentContainerStyle={styles.list}
        contentInsetAdjustmentBehavior="automatic"
        onEndReached={() => setLimit((n) => n + RECORDS_PAGE)}
        onEndReachedThreshold={0.4}
      />
      <RecordExerciseSheet ref={exerciseSheet} exercises={exercises} selected={exerciseId} onChange={setExerciseId} />
      <RecordKindSheet ref={kindSheet} selected={kind} onChange={setKind} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: screenMargin },
  list: { gap: space.xs, paddingHorizontal: screenMargin, paddingBottom: space.xl },
});
