import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View, type NativeSyntheticEvent, type TextInputFocusEventData } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { FlashList } from '@shopify/flash-list';
import * as PopoverPrimitive from '@rn-primitives/popover';
import type { TriggerRef } from '@rn-primitives/popover';

import { applyFilters } from '@/catalog/filter';
import { searchIndex } from '@/catalog/index';
import { headerActions } from '@/components/navigation/header-actions';
import { Button } from '@/components/ui/Button';
import { AppBackground } from '@/components/ui/AppBackground';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { useActiveWorkout } from '@/store/active-workout';
import { usePickerStore } from '@/store/picker';
import { useExerciseIndex, useUsageStats } from '@/hooks/use-exercise-index';
import { HEADER_OVERLAYS_CONTENT } from '@/components/navigation/native-header';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, screenMargin, space } from '@/theme/tokens';
import { ExerciseRow } from './ExerciseRow';
import { sortAlpha } from './exercise-list-data';
import { exerciseCellHeight } from './exercise-list-layout';
import { ExerciseFilterSheet, type ExerciseFilterSheetHandle } from './ExerciseFilterSheet';
import type { Equipment, Muscle } from '@/domain/enums';

type SortKey = 'az' | 'frequent' | 'recent';

const SORT_OPTIONS: SortKey[] = ['az', 'frequent', 'recent'];

export function ExercisePicker({
  mode = 'add',
  workoutExerciseId,
}: {
  mode?: 'add' | 'replace' | 'return' | 'routine';
  workoutExerciseId?: string;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  // I-009: sheet modal with a native header — the transparent header height
  // carries the top padding (H-021 pattern); chromeless fallback keeps 8.
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const { index } = useExerciseIndex();
  const { frequency, recency } = useUsageStats();
  const addExercises = useActiveWorkout((s) => s.addExercises);
  const replaceExercise = useActiveWorkout((s) => s.replaceExercise);
  const request = usePickerStore((s) => s.request);
  const [query, setQuery] = useState('');
  const [muscles, setMuscles] = useState<Set<Muscle>>(new Set());
  const [equipment, setEquipment] = useState<Set<Equipment>>(new Set());
  const [sort, setSort] = useState<SortKey>('frequent');
  const [selected, setSelected] = useState<string[]>(() => {
    const pending = usePickerStore.getState().preselectId;
    return pending ? [pending] : [];
  });
  const sortTriggerRef = useRef<TriggerRef>(null);
  const muscleSheetRef = useRef<ExerciseFilterSheetHandle>(null);
  const equipmentSheetRef = useRef<ExerciseFilterSheetHandle>(null);

  useEffect(() => {
    // An exercise just created from the editor pre-selects itself here (spec 03.3):
    // consume the external request, then listen for later ones.
    if (usePickerStore.getState().preselectId) usePickerStore.getState().setPreselectId(null);
    return usePickerStore.subscribe((s) => {
      const id = s.preselectId;
      if (id) {
        usePickerStore.getState().setPreselectId(null);
        setSelected((prev) => (prev.includes(id) ? prev : [...prev, id]));
      }
    });
  }, []);

  // A→Z is sorted once per index (shared with the Exercices tab); filtering keeps the order.
  const sorted = useMemo(() => applyFilters(sort === 'az' ? sortAlpha(index) : index, muscles, equipment), [index, sort, muscles, equipment]);

  const searched = useMemo(() => {
    const opts: { frequency?: Record<string, number>; recency?: Record<string, number> } = {};
    if (sort === 'frequent') opts.frequency = frequency;
    if (sort === 'recent') opts.recency = recency;
    return searchIndex(sorted, query, { ...opts, limit: 200 });
  }, [sorted, query, frequency, recency, sort]);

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

  const createHref = query
    ? { pathname: '/exercise/edit' as const, params: { returnTo: 'picker', name: query } }
    : { pathname: '/exercise/edit' as const, params: { returnTo: 'picker' } };

  // I-009: the query lives in the native header search bar (same pattern as
  // the Exercices tab). The callback is stable so re-renders never reset
  // the native field.
  const handleSearchChange = useCallback((event: NativeSyntheticEvent<TextInputFocusEventData>) => {
    setQuery(event.nativeEvent.text);
  }, []);
  const handleSearchSubmit = useCallback(() => {
    Keyboard.dismiss();
  }, []);

  // Position of each selected exercise. Rows are memoised and `toggle` is
  // stable, so a tap re-renders only the rows whose order changed.
  const orderById = useMemo(() => new Map(selected.map((id, i) => [id, i + 1])), [selected]);
  const renderRow = useCallback(
    ({ item }: { item: (typeof searched)[number] }) => (
      <View style={styles.cell}>
        <ExerciseRow view={item} selectable selectedOrder={orderById.get(item.id) ?? null} onPress={toggle} />
      </View>
    ),
    [orderById, toggle],
  );

  return (
    <>
      {/* I-009: native header (compact — a modal task never takes the large
          title): close leading, "Créer" trailing, native search bar. */}
      <Stack.Screen
        options={{
          title: mode === 'replace' ? t('workout.block.replace') : t('workout.picker.title'),
          headerLargeTitle: false,
          ...headerActions({
            left: [{ kind: 'icon', icon: 'close', label: t('common.close'), onPress: () => router.back() }],
            right: [{ kind: 'text', label: t('workout.picker.create'), onPress: () => router.push(createHref) }],
          }),
          headerSearchBarOptions: {
            placeholder: t('workout.picker.searchPlaceholder'),
            cancelButtonText: t('common.cancel'),
            hideWhenScrolling: false,
            onChangeText: handleSearchChange,
            onSearchButtonPress: (event) => {
              handleSearchChange(event);
              handleSearchSubmit();
            },
            onCancelButtonPress: () => setQuery(''),
          },
        }}
      />
      <View style={[styles.container, { paddingTop: headerHeight > 0 && HEADER_OVERLAYS_CONTENT ? headerHeight + space.sm : 8 }]}>
      {/* J-001: modals that present on their own carry their own background copy. */}
      <AppBackground />
      <View style={styles.controlsRow}>
        <PopoverPrimitive.Root>
          <PopoverPrimitive.Trigger ref={sortTriggerRef} asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('exercises.sort.label')} : ${t(`exercises.sort.${sort}`)}`}
              hitSlop={8}
              style={styles.sortTrigger}
            >
              <Text variant="caption" tone="t3">
                {t('exercises.sort.label')} : {t(`exercises.sort.${sort}`)}
              </Text>
            </Pressable>
          </PopoverPrimitive.Trigger>
          <PopoverPrimitive.Portal>
            <PopoverPrimitive.Overlay style={StyleSheet.absoluteFill} />
            <PopoverPrimitive.Content style={{ ...styles.popover, backgroundColor: c.sheet, borderColor: c.line }}>
              {SORT_OPTIONS.map((key) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={t(`exercises.sort.${key}`)}
                  onPress={() => {
                    haptics.selection();
                    setSort(key);
                    sortTriggerRef.current?.close();
                  }}
                  style={[styles.sortRow, { borderColor: sort === key ? c.edge : c.line }]}
                >
                  <Text variant="bodySm">{t(`exercises.sort.${key}`)}</Text>
                </Pressable>
              ))}
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>
        <Chip
          label={muscles.size > 0 ? t('exercises.filters.withCount', { label: t('exercises.filters.muscle'), count: muscles.size }) : t('exercises.filters.muscle')}
          selected={muscles.size > 0}
          onPress={() => muscleSheetRef.current?.present()}
          size="sm"
        />
        <Chip
          label={equipment.size > 0 ? t('exercises.filters.withCount', { label: t('exercises.filters.equipment'), count: equipment.size }) : t('exercises.filters.equipment')}
          selected={equipment.size > 0}
          onPress={() => equipmentSheetRef.current?.present()}
          size="sm"
        />
      </View>
      {searched.length === 0 ? (
        <EmptyState
          title={t('exercises.emptySearch.title', { query })}
          body={t('exercises.emptySearch.body')}
          cta={{ title: t('exercises.emptySearch.cta', { query }), onPress: () => router.push(createHref) }}
        />
      ) : (
        <FlashList
          data={searched}
          keyExtractor={keyOf}
          renderItem={renderRow}
          extraData={orderById}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
        />
      )}
      {selected.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: c.chrome }]}>
          {mode === 'replace' ? (
            <Button title={t('exercises.replace')} size="lg" style={styles.dockPrimary} onPress={() => onConfirm(false)} />
          ) : (
            <>
              <Button title={t('exercises.addCount', { count: selected.length })} size="lg" style={styles.dockPrimary} onPress={() => onConfirm(false)} />
              {selected.length >= 2 ? <Button title={t('exercises.addSuperset')} variant="secondary" size="md" onPress={() => onConfirm(true)} /> : null}
            </>
          )}
        </View>
      ) : null}
      <ExerciseFilterSheet
        ref={muscleSheetRef}
        kind="muscle"
        selected={[...muscles]}
        onChange={(next) => setMuscles(new Set(next as Muscle[]))}
        count={searched.length}
      />
      <ExerciseFilterSheet
        ref={equipmentSheetRef}
        kind="equipment"
        selected={[...equipment]}
        onChange={(next) => setEquipment(new Set(next as Equipment[]))}
        count={searched.length}
      />
      </View>
    </>
  );
}

const keyOf = (item: { id: string }) => item.id;

const styles = StyleSheet.create({
  container: { flex: 1, gap: space.md, paddingHorizontal: screenMargin },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sortTrigger: { minHeight: 44, justifyContent: 'center', paddingRight: space.sm },
  popover: { padding: space.md, gap: space.sm, borderWidth: 1, borderRadius: radius.md, width: 280 },
  sortRow: { flexDirection: 'row', alignItems: 'center', padding: space.sm, borderWidth: 1, borderRadius: radius.row },
  // FlashList positions its cells itself: the gap lives inside each cell.
  cell: { height: exerciseCellHeight('row', space.sm) },
  list: { paddingBottom: space.lg },
  footer: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginHorizontal: -screenMargin, paddingHorizontal: screenMargin, paddingVertical: space.sm },
  dockPrimary: { flex: 1 },
});
