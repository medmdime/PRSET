import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseBlock } from '@/components/logger/ExerciseBlock';
import { RestTimerBanner } from '@/components/logger/RestTimerBanner';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { resolveExercise } from '@/catalog/index';
import { exercises } from '@/db/schema';
import type { WorkoutTree } from '@/db/repo/workouts';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi } from '@/store/logger-ui';
import { showToast } from '@/store/toast';
import type { AppLocale } from '@/lib/locale';
import {loggerMargin, space} from '@/theme/tokens';

export function LoggerExerciseList({
  workout,
  custom,
  locale,
  keyboardVisible,
  panelHeight,
  onMenu,
}: {
  workout: WorkoutTree;
  custom: typeof exercises.$inferSelect[];
  locale: AppLocale;
  keyboardVisible: boolean;
  panelHeight: number;
  onMenu: (workoutExerciseId: string) => void;
}) {
  const { t } = useTranslation();
  const addSet = useActiveWorkout((s) => s.addSet);
  const mode = useActiveWorkout((s) => s.mode);
  const isEdit = mode === 'edit';
  const focusedField = useLoggerUi((s) => s.focusedField);
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList>(null);
  const views = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveExercise>>();
    for (const we of workout.exercises) map.set(we.id, resolveExercise(we.exerciseId, custom, locale));
    return map;
  }, [workout.exercises, custom, locale]);
  const renderItem = useCallback(
    ({ item }: { item: (typeof workout.exercises)[number] }) => (
      <ExerciseBlock
        view={views.get(item.id) ?? null}
        sets={item.sets}
        note={item.note}
        supersetGroup={item.supersetGroup}
        workoutExerciseId={item.id}
        onMenu={() => onMenu(item.id)}
        onAddSet={async () => {
          const total = workout.exercises.flatMap((e) => e.sets).length;
          if (total >= 150) {
            showToast({ message: t('workout.setLimit') });
            return;
          }
          try {
            await addSet(item.id);
          } catch {
            showToast({ message: t('workout.setLimit') });
          }
        }}
      />
    ),
    [views, workout, addSet, onMenu, t],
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
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        isEdit ? (
          <Card level={2} style={styles.editBanner}>
            <Text variant="caption" tone="t2">
              {t('workout.edit.banner')}
            </Text>
          </Card>
        ) : mode === 'live' ? (
          <RestTimerBanner />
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
});