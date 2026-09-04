import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseBlock } from '@/components/logger/ExerciseBlock';
import { RestTimerBanner } from '@/components/logger/RestTimerBanner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { resolveExercise } from '@/catalog/index';
import { exercises } from '@/db/schema';
import type { WorkoutTree } from '@/db/repo/workouts';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi } from '@/store/logger-ui';
import { showToast } from '@/store/toast';
import type { AppLocale } from '@/lib/locale';
import { loggerMargin, space } from '@/theme/tokens';

function isDev(): boolean {
  const dev = (globalThis as { __DEV__?: unknown }).__DEV__;
  if (typeof dev === 'boolean') return dev;
  return typeof process !== 'undefined' && process.env['NODE_ENV'] !== 'production';
}

type ExerciseItem = WorkoutTree['exercises'][number];

export function LoggerExerciseList({
  workout,
  custom,
  locale,
  keyboardVisible,
  panelHeight,
  onMenu,
  onAddExercise,
}: {
  workout: WorkoutTree;
  custom: typeof exercises.$inferSelect[];
  locale: AppLocale;
  keyboardVisible: boolean;
  panelHeight: number;
  onMenu: (workoutExerciseId: string) => void;
  onAddExercise: () => void;
}) {
  const { t } = useTranslation();
  const addSet = useActiveWorkout((s) => s.addSet);
  const mode = useActiveWorkout((s) => s.mode);
  const isEdit = mode === 'edit';
  const focusedField = useLoggerUi((s) => s.focusedField);
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList>(null);
  // I-006 item 1: dev-only mount timer around the first paint. Read it in the
  // simulator console (`logger:mount: 123.45ms`); the before/after numbers for
  // this ticket are noted in tickets/I-006-logger-open-performance.md.
  useEffect(() => {
    if (!isDev()) return;
    console.time('logger:mount');
    const raf = requestAnimationFrame(() => console.timeEnd('logger:mount'));
    return () => cancelAnimationFrame(raf);
  }, []);
  const views = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveExercise>>();
    for (const we of workout.exercises) map.set(we.id, resolveExercise(we.exerciseId, custom, locale));
    return map;
  }, [workout.exercises, custom, locale]);
  // Stable callbacks (id-keyed) so the memoised ExerciseBlock keeps its props
  // across store updates that touch other blocks. The 150-set guard reads the
  // store via getState so this never subscribes to the whole workout.
  const handleMenu = useCallback((workoutExerciseId: string) => onMenu(workoutExerciseId), [onMenu]);
  const handleAddSet = useCallback(
    async (workoutExerciseId: string) => {
      const total = (useActiveWorkout.getState().workout?.exercises.flatMap((e) => e.sets).length ?? 0);
      if (total >= 150) {
        showToast({ message: t('workout.setLimit') });
        return;
      }
      try {
        await addSet(workoutExerciseId);
      } catch {
        showToast({ message: t('workout.setLimit') });
      }
    },
    [addSet, t],
  );
  const keyExtractor = useCallback((item: ExerciseItem) => item.id, []);
  const renderItem = useCallback(
    ({ item }: { item: ExerciseItem }) => (
      <ExerciseBlock
        view={views.get(item.id) ?? null}
        sets={item.sets}
        note={item.note}
        supersetGroup={item.supersetGroup}
        workoutExerciseId={item.id}
        onMenu={handleMenu}
        onAddSet={handleAddSet}
      />
    ),
    [views, handleMenu, handleAddSet],
  );
  // I-006 item 2: the "Ajouter un exercice" footer scrolls with the list
  // instead of living in a sticky dock, so it never forces extra blocks to
  // mount. The sticky LoggerFooter keeps the abandon action only.
  const listFooter = useMemo(
    () => (
      <View style={styles.footer}>
        <Button title={t('workout.addExercise')} variant="secondary" size="md" onPress={onAddExercise} style={styles.footerButton} />
      </View>
    ),
    [onAddExercise, t],
  );

  useEffect(() => {
    if (!focusedField) return;
    const idx = workout.exercises.findIndex((we) => we.sets.some((s) => s.id === focusedField.setId));
    if (idx === -1) return;
    const timer = setTimeout(() => {
      try {
        listRef.current?.scrollToIndex({ index: idx, animated: true, viewPosition: 0.2 });
      } catch {}
    }, 100);
    return () => clearTimeout(timer);
  }, [focusedField, workout]);

  return (
    <FlatList
      ref={listRef}
      data={workout.exercises}
      keyExtractor={keyExtractor}
      // I-006 item 2: progressive mount for 8–10 exercise routines. No
      // getItemLayout: blocks have variable heights (set counts differ), so a
      // fixed layout would misplace rows. No FlashList: not in docs/STACK.md
      // and no new dependency allowed.
      initialNumToRender={2}
      windowSize={5}
      removeClippedSubviews
      ListFooterComponent={listFooter}
      ListHeaderComponent={
        isEdit ? (
          <Card level={2} style={styles.editBanner}>
            <Text variant="caption" tone="t2">
              {t('workout.edit.banner')}
            </Text>
          </Card>
        ) : mode === 'live' ? (
          <RestTimerBanner custom={custom} />
        ) : null
      }
      contentContainerStyle={[styles.list, { paddingBottom: keyboardVisible ? panelHeight : insets.bottom + 16 }]}
      keyboardShouldPersistTaps="always"
      onScrollBeginDrag={() => {
        // do not blur automatically; only after large scroll could blur but keep parallel panel behavior
      }}
      renderItem={renderItem}
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: space.lg, padding: loggerMargin },
  editBanner: { marginBottom: space.xs },
  footer: { paddingTop: space.xs },
  footerButton: { alignSelf: 'stretch' },
});