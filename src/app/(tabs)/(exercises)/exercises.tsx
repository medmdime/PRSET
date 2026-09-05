import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Keyboard, type NativeSyntheticEvent, type TextInputFocusEventData } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ExerciseFilterSheet, type ExerciseFilterSheetHandle } from '@/components/exercises/ExerciseFilterSheet';
import { buildExerciseListLayout } from '@/components/exercises/exercise-list-layout';
import { ExerciseListControls } from '@/components/exercises/ExerciseListControls';
import { ExerciseListView, type ListItem } from '@/components/exercises/ExerciseListView';
import { applyFilters } from '@/catalog/filter';
import { searchIndex } from '@/catalog/index';
import type { ExerciseView } from '@/catalog/types';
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
  const handleSortChange = (next: Sort) => {
    setSort(next);
    kv().set(SORT_KEY, next);
  };
  const muscleSheet = useRef<ExerciseFilterSheetHandle>(null);
  const equipSheet = useRef<ExerciseFilterSheetHandle>(null);

  const filtered = useMemo(() => {
    const ranked = query.trim() ? searchIndex(index, query, { frequency, recency, limit: 200 }) : [...index];
    const list = applyFilters(ranked, muscles, equipment);
    if (!query.trim()) {
      if (sort === 'alpha') list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      else if (sort === 'frequent') list.sort((a, b) => (frequency[b.id] ?? 0) - (frequency[a.id] ?? 0) || a.name.localeCompare(b.name, 'fr'));
      else if (sort === 'recent') list.sort((a, b) => (recency[b.id] ?? 0) - (recency[a.id] ?? 0) || a.name.localeCompare(b.name, 'fr'));
    }
    return list;
  }, [index, query, muscles, equipment, sort, frequency, recency]);

  const items = useMemo<ListItem[]>(() => {
    if (query.trim() || sort !== 'alpha') return filtered.map((v) => ({ key: v.id, type: 'row' as const, view: v }));
    const groups = new Map<string, ExerciseView[]>();
    for (const v of filtered) {
      const letter = (v.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0] ?? '?').toUpperCase();
      const arr = groups.get(letter) ?? [];
      arr.push(v);
      groups.set(letter, arr);
    }
    const out: ListItem[] = [];
    for (const [letter, data] of groups) {
      out.push({ key: `h-${letter}`, type: 'header', letter });
      for (const v of data) out.push({ key: v.id, type: 'row', view: v });
    }
    return out;
  }, [filtered, query, sort]);

  const layout = useMemo(() => buildExerciseListLayout(items.map((it) => it.type)), [items]);
  const sticky = useMemo(() => items.map((it, i) => (it.type === 'header' ? i : -1)).filter((i) => i >= 0), [items]);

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
  const handleSubmit = useCallback(() => {
    Keyboard.dismiss();
    AccessibilityInfo.announceForAccessibility(t('exercises.resultCount', { count: filtered.length }));
  }, [filtered.length, t]);

  // K-010: the exercise list is the screen's first descendant at the top
  // edge with `contentInsetAdjustmentBehavior="automatic"` (see
  // `ExerciseListView`) so the native large title collapses and blurs like
  // Profil; the sort/filter controls render in its `ListHeaderComponent`.
  const controls = (
    <ExerciseListControls
      sort={sort}
      onSortChange={handleSortChange}
      muscles={[...muscles]}
      equipment={[...equipment]}
      onRemoveMuscle={(m) => setMuscles((prev) => { const n = new Set(prev); n.delete(m); return n; })}
      onRemoveEquipment={(e) => setEquipment((prev) => { const n = new Set(prev); n.delete(e); return n; })}
      onClearAll={() => { setMuscles(new Set()); setEquipment(new Set()); }}
      onOpenMuscles={() => muscleSheet.current?.present()}
      onOpenEquipment={() => equipSheet.current?.present()}
    />
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerSearchBarOptions: {
            placeholder: t('exercises.searchPlaceholder'),
            cancelButtonText: t('common.cancel'),
            hideWhenScrolling: false,
            onChangeText: handleSearchChange,
            onSearchButtonPress: (event) => {
              handleSearchChange(event);
              handleSubmit();
            },
            onCancelButtonPress: () => setQuery(''),
          },
        }}
      />
      <ExerciseListView
        isReady={isReady}
        query={query}
        items={items}
        layout={layout}
        sticky={sticky}
        header={controls}
        onPressRow={(id) => router.push({ pathname: '/exercise/[id]', params: { id } })}
        onEmptyCta={() => router.push({ pathname: '/exercise/edit', params: { name: query } })}
      />
      <ExerciseFilterSheet ref={muscleSheet} kind="muscle" selected={[...muscles]} onChange={(next) => setMuscles(new Set(next as Muscle[]))} count={filtered.length} />
      <ExerciseFilterSheet ref={equipSheet} kind="equipment" selected={[...equipment]} onChange={(next) => setEquipment(new Set(next as Equipment[]))} count={filtered.length} />
    </>
  );
}