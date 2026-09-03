import React, { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ActiveFilterChips } from '@/components/exercises/ActiveFilterChips';
import { ExerciseFilterSheet, type ExerciseFilterSheetHandle } from '@/components/exercises/ExerciseFilterSheet';
import { ExerciseRow } from '@/components/exercises/ExerciseRow';
import { applyFilters } from '@/catalog/filter';
import { searchIndex } from '@/catalog/index';
import type { ExerciseView } from '@/catalog/types';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { IconClose } from '@/components/ui/icons';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import type { Equipment, Muscle } from '@/domain/enums';
import { useExerciseIndex, useUsageStats } from '@/hooks/use-exercise-index';
import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin } from '@/theme/tokens';

const ROW_H = 56;
const HEADER_H = 24;
type Sort = 'alpha' | 'frequent' | 'recent';
type Item = { key: string; type: 'header' | 'row'; letter?: string; view?: ExerciseView };

export default function ExercisesScreen() {
  const { t } = useTranslation();
  const { c } = useTheme();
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

  const items = useMemo<Item[]>(() => {
    if (query.trim() || sort !== 'alpha') return filtered.map((v) => ({ key: v.id, type: 'row' as const, view: v }));
    const groups = new Map<string, ExerciseView[]>();
    for (const v of filtered) {
      const letter = (v.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0] ?? '?').toUpperCase();
      const arr = groups.get(letter) ?? [];
      arr.push(v);
      groups.set(letter, arr);
    }
    const out: Item[] = [];
    for (const [letter, data] of groups) {
      out.push({ key: `h-${letter}`, type: 'header', letter });
      for (const v of data) out.push({ key: v.id, type: 'row', view: v });
    }
    return out;
  }, [filtered, query, sort]);

  const layout = useMemo(() => {
    const lengths = items.map((it) => (it.type === 'header' ? HEADER_H : ROW_H));
    return lengths.map((length, i) => ({
      length,
      offset: lengths.slice(0, i).reduce((s, l) => s + l, 0),
      index: 0,
    }));
  }, [items]);
  const sticky = useMemo(() => items.map((it, i) => (it.type === 'header' ? i : -1)).filter((i) => i >= 0), [items]);

  const muscleLabel = muscles.size > 0 ? t('exercises.filters.withCount', { label: t('exercises.filters.muscle'), count: muscles.size }) : t('exercises.filters.muscle');
  const equipLabel = equipment.size > 0 ? t('exercises.filters.withCount', { label: t('exercises.filters.equipment'), count: equipment.size }) : t('exercises.filters.equipment');

  return (
    <Screen
      title={t('exercises.title')}
      accessory={<IconButton icon="plus" label={t('exercises.create')} size={44} onPress={() => router.push('/exercise/edit' as never)} />}
      fixed
    >
      <View style={styles.top}>
        <Field
          value={query}
          onChangeText={setQuery}
          placeholder={t('exercises.searchPlaceholder')}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityRole="search"
          right={
            query ? (
              <Pressable accessibilityRole="button" accessibilityLabel={t('common.clear')} hitSlop={8} onPress={() => setQuery('')}>
                <IconClose size={16} />
              </Pressable>
            ) : null
          }
        />
        <SegmentedControl
          options={[
            { key: 'alpha', label: t('exercises.sort.alpha') },
            { key: 'frequent', label: t('exercises.sort.frequent') },
            { key: 'recent', label: t('exercises.sort.recent') },
          ]}
          value={sort}
          onChange={(k) => setSort(k as Sort)}
        />
        <View style={styles.filterRow}>
          <Chip label={muscleLabel} selected={muscles.size > 0} onPress={() => muscleSheet.current?.present()} />
          <Chip label={equipLabel} selected={equipment.size > 0} onPress={() => equipSheet.current?.present()} />
        </View>
        {muscles.size + equipment.size > 0 ? (
          <ActiveFilterChips
            muscles={[...muscles]}
            equipment={[...equipment]}
            onRemoveMuscle={(m) => {
              const n = new Set(muscles);
              n.delete(m as Muscle);
              setMuscles(n);
            }}
            onRemoveEquipment={(e) => {
              const n = new Set(equipment);
              n.delete(e as Equipment);
              setEquipment(n);
            }}
            onClearAll={() => {
              setMuscles(new Set());
              setEquipment(new Set());
            }}
          />
        ) : null}
      </View>
      {!isReady ? (
        <View style={styles.skeletons}>
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} height={ROW_H} radius={12} />
          ))}
        </View>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={query ? t('exercises.emptySearch.title', { query }) : t('exercises.empty')}
          body={query ? t('exercises.emptySearch.body') : undefined}
          cta={
            query
              ? {
                  title: t('exercises.emptySearch.cta', { query }),
                  onPress: () => router.push({ pathname: '/exercise/edit', params: { name: query } } as never),
                }
              : undefined
          }
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.key}
          renderItem={({ item }) =>
            item.type === 'header' ? (
              <View style={[styles.stickyHeader, { backgroundColor: c.bg }]}>
                <Text variant="micro" tone="t3">
                  {item.letter}
                </Text>
              </View>
            ) : (
              <ExerciseRow view={item.view!} onPress={() => router.push(`/exercise/${item.view!.id}` as never)} />
            )
          }
          getItemLayout={(_, i) => layout[i]!}
          stickyHeaderIndices={sticky}
          initialNumToRender={20}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
        />
      )}
      <ExerciseFilterSheet ref={muscleSheet} kind="muscle" selected={[...muscles]} onChange={(next) => setMuscles(new Set(next as Muscle[]))} count={filtered.length} />
      <ExerciseFilterSheet ref={equipSheet} kind="equipment" selected={[...equipment]} onChange={(next) => setEquipment(new Set(next as Equipment[]))} count={filtered.length} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { gap: 12, paddingHorizontal: screenMargin, paddingTop: 8 },
  filterRow: { flexDirection: 'row', gap: 8 },
  list: { gap: 4, paddingHorizontal: screenMargin, paddingBottom: 24 },
  skeletons: { gap: 8, paddingHorizontal: screenMargin, paddingTop: 8 },
  stickyHeader: { height: HEADER_H, justifyContent: 'flex-end', paddingBottom: 4 },
});