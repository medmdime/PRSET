import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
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
import { space } from '@/theme/tokens';

export function ExercisePicker({
  mode = 'add',
  workoutExerciseId,
}: {
  mode?: 'add' | 'replace' | 'return' | 'routine';
  workoutExerciseId?: string;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { index } = useExerciseIndex();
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

  const toggle = useCallback((id: string) => {
    haptics.selection();
    setSelected((prev) => {
      if (mode === 'replace') return [id];
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return [...prev, id];
    });
  }, [mode]);

  const onConfirm = async (superset: boolean) => {
    if (selected.length === 0) return;
    haptics.light();
    if (mode === 'add') {
      await addExercises(selected, { superset });
    } else if (mode === 'routine') {
      const { useRoutineEditor } = await import('@/store/routine-editor');
      const editor = useRoutineEditor.getState();
      if (editor.pendingReplace && selected[0]) editor.replaceExercise(editor.pendingReplace, selected[0]);
      else await editor.addExercises(selected);
    } else if (mode === 'replace' && workoutExerciseId && selected[0]) {
      await replaceExercise(workoutExerciseId, selected[0]!);
    } else if (mode === 'return' && request?.onDone) {
      request.onDone(selected, { superset });
    }
    router.back();
  };

  const renderRow = useCallback(
    ({ item }: { item: (typeof searched)[number] }) => {
      const order = selected.indexOf(item.id) >= 0 ? selected.indexOf(item.id) + 1 : null;
      return <ExerciseRow view={item} selectable selectedOrder={order} onPress={() => toggle(item.id)} />;
    },
    [selected, toggle],
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={() => router.back()} />
        <Text variant="title">{t('exercises.pickTitle')}</Text>
        <Button title={t('exercises.create')} variant="ghost" size="sm" onPress={() => router.push(`/exercise/edit?name=${encodeURIComponent(query)}` as never)} />
      </View>
      <Field
        value={query}
        onChangeText={setQuery}
        placeholder={t('exercises.searchPlaceholder')}
        autoFocus
        right={
          query ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.clear')}
              onPress={() => setQuery('')}
              hitSlop={8}
              style={styles.clearBtn}
            >
              <Text variant="headline" tone="t3">
                {'✕'}
              </Text>
            </Pressable>
          ) : null
        }
      />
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
          cta={{ title: t('exercises.createNamed', { query: debounced }), onPress: () => router.push(`/exercise/edit?name=${encodeURIComponent(debounced)}` as never) }}
        />
      ) : (
        <FlatList
          data={searched}
          keyExtractor={(item) => item.id}
          renderItem={renderRow}
          getItemLayout={(_, index) => ({ length: 56, offset: 56 * index, index })}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
        />
      )}
      {selected.length > 0 ? (
        <View style={styles.footer}>
          {mode === 'replace' ? (
            <Button title={t('exercises.replace')} onPress={() => onConfirm(false)} />
          ) : (
            <>
              <Button title={t('exercises.addCount', { count: selected.length })} onPress={() => onConfirm(false)} />
              {selected.length >= 2 ? <Button title={t('exercises.addSuperset')} variant="ghost" onPress={() => onConfirm(true)} /> : null}
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: space.md, padding: space.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  clearBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  list: { gap: space.sm, paddingBottom: space.lg },
  footer: { gap: space.sm, paddingTop: space.sm },
});
