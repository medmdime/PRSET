import React, { useMemo, useState, useEffect } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { applyFilters } from '@/catalog/filter';
import { searchIndex } from '@/catalog/index';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { useActiveWorkout } from '@/store/active-workout';
import { usePickerStore } from '@/store/picker';
import { useExerciseIndex, useUsageStats } from '@/hooks/use-exercise-index';
import { ExerciseRow } from './ExerciseRow';
import { ExerciseFilters } from './ExerciseFilters';
import type { Equipment, Muscle } from '@/domain/enums';

export function ExercisePicker({
  mode = 'add',
  workoutExerciseId,
}: {
  mode?: 'add' | 'replace' | 'return' | 'routine';
  workoutExerciseId?: string;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const index = useExerciseIndex();
  const { frequency, recency } = useUsageStats();
  const addExercises = useActiveWorkout((s) => s.addExercises);
  const replaceExercise = useActiveWorkout((s) => s.replaceExercise);
  const request = usePickerStore((s) => s.request);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [muscles, setMuscles] = useState<Set<Muscle>>(new Set());
  const [equipment, setEquipment] = useState<Set<Equipment>>(new Set());
  const [sort, setSort] = useState<'az' | 'frequent' | 'recent'>('frequent');
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), 100);
    return () => clearTimeout(id);
  }, [query]);

  const filtered = useMemo(() => applyFilters(index, muscles, equipment), [index, muscles, equipment]);

  const sorted = useMemo(() => {
    if (sort === 'az') return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    return filtered;
  }, [filtered, sort]);

  const searched = useMemo(() => {
    const opts: { frequency?: Record<string, number>; recency?: Record<string, number> } = {};
    if (sort === 'frequent') opts.frequency = frequency;
    if (sort === 'recent') opts.recency = recency;
    if (sort === 'az') return searchIndex(sorted, debounced, { limit: 200 });
    return searchIndex(sorted, debounced, { ...opts, limit: 200 });
  }, [sorted, debounced, frequency, recency, sort]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (mode === 'replace') return [id];
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return [...prev, id];
    });
  };

  const onConfirm = async (superset: boolean) => {
    if (selected.length === 0) return;
    haptics.light();
    if (mode === 'add') {
      await addExercises(selected, { superset });
    } else if (mode === 'routine') {
      const { useRoutineEditor } = await import('@/store/routine-editor');
      await useRoutineEditor.getState().addExercises(selected);
    } else if (mode === 'replace' && workoutExerciseId && selected[0]) {
      await replaceExercise(workoutExerciseId, selected[0]!);
    } else if (mode === 'return' && request?.onDone) {
      request.onDone(selected, { superset });
    }
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="title">{t('exercises.pickTitle')}</Text>
        <Button title={t('exercises.create')} variant="ghost" size="sm" onPress={() => router.push(`/exercise/new?name=${encodeURIComponent(query)}` as never)} />
      </View>
      <Field value={query} onChangeText={setQuery} placeholder={t('exercises.searchPlaceholder')} />
      <SegmentedControl
        options={[
          { key: 'az', label: t('exercises.sort.az') },
          { key: 'frequent', label: t('exercises.sort.frequent') },
          { key: 'recent', label: t('exercises.sort.recent') },
        ]}
        value={sort}
        onChange={(k) => setSort(k as 'az' | 'frequent' | 'recent')}
      />
      <ExerciseFilters muscles={muscles} equipment={equipment} onChangeMuscles={setMuscles} onChangeEquipment={setEquipment} />
      {searched.length === 0 ? (
        <EmptyState
          title={t('exercises.noResult', { query: debounced })}
          cta={{ title: t('exercises.createNamed', { query: debounced }), onPress: () => router.push(`/exercise/new?name=${encodeURIComponent(debounced)}` as never) }}
        />
      ) : (
        <FlatList
          data={searched}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const order = selected.indexOf(item.id) >= 0 ? selected.indexOf(item.id) + 1 : null;
            return <ExerciseRow view={item} selectedOrder={order} onPress={() => toggle(item.id)} />;
          }}
          getItemLayout={(_, index) => ({ length: 56, offset: 56 * index, index })}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
        />
      )}
      <View style={styles.footer}>
        {mode === 'replace' ? (
          <Button title={t('exercises.replace')} onPress={() => onConfirm(false)} disabled={selected.length === 0} />
        ) : (
          <>
            <Button title={t('exercises.addCount', { count: selected.length })} onPress={() => onConfirm(false)} disabled={selected.length === 0} />
            {selected.length >= 2 ? <Button title={t('exercises.addSuperset')} variant="ghost" onPress={() => onConfirm(true)} /> : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 12, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  list: { gap: 8, paddingBottom: 16 },
  footer: { gap: 8, paddingTop: 8 },
});
