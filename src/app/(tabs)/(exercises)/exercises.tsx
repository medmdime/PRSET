import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Keyboard, type NativeSyntheticEvent, type TextInputFocusEventData } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ExerciseFilterSheet, type ExerciseFilterSheetHandle } from '@/components/exercises/ExerciseFilterSheet';
import { buildExerciseListItems, sortAlpha, sortByUsage } from '@/components/exercises/exercise-list-data';
import { ExerciseListControls } from '@/components/exercises/ExerciseListControls';
import { ExerciseListView } from '@/components/exercises/ExerciseListView';
import { applyFilters } from '@/catalog/filter';
import { searchIndex } from '@/catalog/index';
import type { Equipment, Muscle } from '@/domain/enums';
import { useExerciseIndex, useUsageStats } from '@/hooks/use-exercise-index';
import { kv } from '@/lib/mmkv';

type Sort = 'alpha' | 'frequent' | 'recent';

const SORT_KEY = 'exercises.sort';

function isSort(value: unknown): value is Sort {
  return value === 'alpha' || value === 'frequent' || value === 'recent';
}

export default function ExercisesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { index, isReady } = useExerciseIndex();
  const { frequency, recency } = useUsageStats();
  const [query, setQuery] = useState('');
  const [muscles, setMuscles] = useState<Set<Muscle>>(new Set());
  const [equipment, setEquipment] = useState<Set<Equipment>>(new Set());
  const [sort, setSort] = useState<Sort>(() => {
    const saved = kv().getString(SORT_KEY);
    return isSort(saved) ? saved : 'alpha';
  });
  const handleSortChange = useCallback((next: Sort) => {
    setSort(next);
    kv().set(SORT_KEY, next);
  }, []);
  const muscleSheet = useRef<ExerciseFilterSheetHandle>(null);
  const equipSheet = useRef<ExerciseFilterSheetHandle>(null);

  const searching = query.trim().length > 0;

  // The index and the usage stats are shared, cached values
  // (`use-exercise-index`): they keep their identity between renders and
  // between visits, so everything below is computed once and only again when
  // the query, a filter, the sort or the data itself changes.
  const filtered = useMemo(() => {
    if (searching) return applyFilters(searchIndex(index, query, { frequency, recency, limit: 200 }), muscles, equipment);
    // A→Z is sorted once per index; filtering keeps that order.
    const alpha = applyFilters(sortAlpha(index), muscles, equipment);
    if (sort === 'frequent') return sortByUsage(alpha, frequency);
    if (sort === 'recent') return sortByUsage(alpha, recency);
    return alpha;
  }, [index, searching, query, muscles, equipment, sort, frequency, recency]);

  const items = useMemo(() => buildExerciseListItems(filtered, !searching && sort === 'alpha'), [filtered, searching, sort]);

  // H-013: the query lives in the native header search bar
  // (`headerSearchBarOptions`) instead of the custom field. The callback is
  // stable so re-renders never reset the native field.
  const handleSearchChange = useCallback((event: NativeSyntheticEvent<TextInputFocusEventData>) => {
    setQuery(event.nativeEvent.text);
  }, []);

  // G-067: the search field never autofocuses (spec 05.1 has no autofocus),
  // so returning from an exercise page cannot re-open the keyboard. The
  // result count is announced once on submit — not on every keystroke — and
  // submit dismisses the keyboard, keeping the JS thread responsive.
  const resultCount = useRef(0);
  useEffect(() => {
    resultCount.current = filtered.length;
  }, [filtered.length]);
  const handleSubmit = useCallback(() => {
    Keyboard.dismiss();
    AccessibilityInfo.announceForAccessibility(t('exercises.resultCount', { count: resultCount.current }));
  }, [t]);

  const muscleList = useMemo(() => [...muscles], [muscles]);
  const equipmentList = useMemo(() => [...equipment], [equipment]);
  const removeMuscle = useCallback((m: Muscle) => setMuscles((prev) => { const n = new Set(prev); n.delete(m); return n; }), []);
  const removeEquipment = useCallback((e: Equipment) => setEquipment((prev) => { const n = new Set(prev); n.delete(e); return n; }), []);
  const clearFilters = useCallback(() => { setMuscles(new Set()); setEquipment(new Set()); }, []);
  const openMuscles = useCallback(() => muscleSheet.current?.present(), []);
  const openEquipment = useCallback(() => equipSheet.current?.present(), []);

  // Stable: the rows are memoised and the list keeps its cells on re-render.
  const openExercise = useCallback((id: string) => router.push({ pathname: '/exercise/[id]', params: { id } }), [router]);
  const createFromQuery = useCallback(() => router.push({ pathname: '/exercise/edit', params: { name: query } }), [router, query]);

  // Stable options: the native search bar is configured once, not on every render.
  const screenOptions = useMemo(
    () => ({
      headerSearchBarOptions: {
        placeholder: t('exercises.searchPlaceholder'),
        cancelButtonText: t('common.cancel'),
        hideWhenScrolling: false,
        onChangeText: handleSearchChange,
        onSearchButtonPress: (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
          handleSearchChange(event);
          handleSubmit();
        },
        onCancelButtonPress: () => setQuery(''),
      },
    }),
    [t, handleSearchChange, handleSubmit],
  );

  // K-010: the exercise list is the screen's first descendant at the top
  // edge with `contentInsetAdjustmentBehavior="automatic"` (see
  // `ExerciseListView`) so the native large title collapses and blurs like
  // Profil; the sort/filter controls render in its `ListHeaderComponent`.
  const controls = useMemo(
    () => (
      <ExerciseListControls
        sort={sort}
        onSortChange={handleSortChange}
        muscles={muscleList}
        equipment={equipmentList}
        onRemoveMuscle={removeMuscle}
        onRemoveEquipment={removeEquipment}
        onClearAll={clearFilters}
        onOpenMuscles={openMuscles}
        onOpenEquipment={openEquipment}
      />
    ),
    [sort, handleSortChange, muscleList, equipmentList, removeMuscle, removeEquipment, clearFilters, openMuscles, openEquipment],
  );

  return (
    <>
      <Stack.Screen options={screenOptions} />
      <ExerciseListView isReady={isReady} query={query} items={items} header={controls} onPressRow={openExercise} onEmptyCta={createFromQuery} />
      <ExerciseFilterSheet ref={muscleSheet} kind="muscle" selected={muscleList} onChange={(next) => setMuscles(new Set(next as Muscle[]))} count={filtered.length} />
      <ExerciseFilterSheet ref={equipSheet} kind="equipment" selected={equipmentList} onChange={(next) => setEquipment(new Set(next as Equipment[]))} count={filtered.length} />
    </>
  );
}
