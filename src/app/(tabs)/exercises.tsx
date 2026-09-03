import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ExerciseFilterSheet, type ExerciseFilterSheetHandle } from '@/components/exercises/ExerciseFilterSheet';
import { ExerciseListControls } from '@/components/exercises/ExerciseListControls';
import { ExerciseListView, HEADER_H, ROW_H, type ListItem } from '@/components/exercises/ExerciseListView';
import { applyFilters } from '@/catalog/filter';
import { searchIndex } from '@/catalog/index';
import type { ExerciseView } from '@/catalog/types';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import type { Equipment, Muscle } from '@/domain/enums';
import { useExerciseIndex, useUsageStats } from '@/hooks/use-exercise-index';

type Sort = 'alpha' | 'frequent' | 'recent';

export default function ExercisesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { index, isReady } = useExerciseIndex();
  const { frequency, recency } = useUsageStats();
  const [query, setQuery] = useState('');
  const [muscles, setMuscles] = useState<Set<Muscle>>(new Set());
  const [equipment, setEquipment] = useState<Set<Equipment>>(new Set());
  const [sort, setSort] = useState<Sort>('alpha');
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

  const layout = useMemo(() => {
    const lengths = items.map((it) => (it.type === 'header' ? HEADER_H : ROW_H));
    return lengths.map((length, i) => ({ length, offset: lengths.slice(0, i).reduce((s, l) => s + l, 0), index: 0 }));
  }, [items]);
  const sticky = useMemo(() => items.map((it, i) => (it.type === 'header' ? i : -1)).filter((i) => i >= 0), [items]);

  return (
    <Screen
      title={t('exercises.title')}
      accessory={<IconButton icon="plus" label={t('exercises.create')} size={44} onPress={() => router.push('/exercise/edit' as never)} />}
      fixed
    >
      <ExerciseListControls
        query={query}
        onQueryChange={setQuery}
        sort={sort}
        onSortChange={setSort}
        muscles={[...muscles]}
        equipment={[...equipment]}
        onRemoveMuscle={(m) => setMuscles((prev) => { const n = new Set(prev); n.delete(m); return n; })}
        onRemoveEquipment={(e) => setEquipment((prev) => { const n = new Set(prev); n.delete(e); return n; })}
        onClearAll={() => { setMuscles(new Set()); setEquipment(new Set()); }}
        onOpenMuscles={() => muscleSheet.current?.present()}
        onOpenEquipment={() => equipSheet.current?.present()}
      />
      <ExerciseListView
        isReady={isReady}
        query={query}
        items={items}
        layout={layout}
        sticky={sticky}
        onPressRow={(id) => router.push(`/exercise/${id}` as never)}
        onEmptyCta={() => router.push({ pathname: '/exercise/edit', params: { name: query } } as never)}
      />
      <ExerciseFilterSheet ref={muscleSheet} kind="muscle" selected={[...muscles]} onChange={(next) => setMuscles(new Set(next as Muscle[]))} count={filtered.length} />
      <ExerciseFilterSheet ref={equipSheet} kind="equipment" selected={[...equipment]} onChange={(next) => setEquipment(new Set(next as Equipment[]))} count={filtered.length} />
    </Screen>
  );
}