import React, { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { columnsFor } from '@/domain/columns';
import { displayNumbers } from '@/domain/set-numbering';
import { useSettings } from '@/store/settings';
import { useLoggerUi } from '@/store/logger-ui';
import { usePreviousPerformance } from '@/hooks/use-previous-performance';
import { useLiveRecords } from '@/hooks/use-live-records';
import type { WorkoutSet } from '@/db/schema';
import type { WorkoutTargetSet } from '@/db/repo/workouts';
import type { ExerciseView } from '@/catalog/types';
import type { FocusedField } from '@/store/logger-ui';

import { SetRow } from './SetRow';
import { space } from '@/theme/tokens';

type FocusField = NonNullable<FocusedField>['field'];

export function SetTable({
  workoutExerciseId,
  exerciseId,
  view,
  sets,
  targetList,
}: {
  workoutExerciseId: string;
  exerciseId: string;
  view: ExerciseView | null;
  sets: WorkoutSet[];
  targetList: WorkoutTargetSet[];
}) {
  const { t } = useTranslation();
  const weightUnit = useSettings((s) => s.weightUnit);
  const showRpe = useSettings((s) => s.showRpe);
  // G-058: no focusedField subscription here — each SetRow subscribes to its
  // own slice, so focus changes no longer re-render the whole table.
  const previous = usePreviousPerformance(exerciseId);
  const { indices } = useLiveRecords(workoutExerciseId, exerciseId, view?.measureType ?? 'weight_reps', sets);
  const display = displayNumbers(sets);
  const cols = columnsFor(view?.measureType ?? 'weight_reps', weightUnit === 'lb' ? t('workout.columns.lb') : t('workout.columns.kg'));
  // I-006: one stable fn for all rows — SetRow is memoised on primitive props
  // plus this reference, so a focus change only re-renders the two rows whose
  // focused slice changed. getState, not a subscription: the table stays out
  // of the focus render path (flush-before-switch lives in the store).
  const handleFocus = useCallback((setId: string, field: FocusField) => {
    const ui = useLoggerUi.getState();
    const cur = ui.focusedField;
    if (cur?.setId === setId && cur?.field === field) ui.blur();
    else ui.setFocus({ setId, field });
  }, []);
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {cols.map((c) =>
          // K-007: PRÉCÉDENT mirrors the row's flexible column (same flex +
          // same row padding/gap), so header labels stay above their inputs.
          c.key === 'previous' ? (
            <Text key={c.key} variant="micro" tone="t2" style={styles.prevHeader} numberOfLines={1}>
              {t(c.label)}
            </Text>
          ) : (
            <Text key={c.key} variant="micro" tone="t2" style={{ width: c.width, textAlign: 'center' }}>
              {t(c.label)}
            </Text>
          ),
        )}
      </View>
      {sets.map((s, idx) => {
        const prev = previous[idx] ?? null;
        const tar = targetList[idx] ?? null;
        return (
          <SetRow
            key={s.id}
            setId={s.id}
            setType={s.setType}
            completed={!!s.completed}
            weightKg={s.weightKg}
            reps={s.reps}
            durationS={s.durationS}
            distanceM={s.distanceM}
            rpe={s.rpe}
            index={idx}
            displayIndex={display[idx] as string | number}
            measureType={view?.measureType ?? 'weight_reps'}
            prevWeightKg={prev?.weightKg ?? null}
            prevReps={prev?.reps ?? null}
            prevDurationS={prev?.durationS ?? null}
            prevDistanceM={prev?.distanceM ?? null}
            prevRpe={prev?.rpe ?? null}
            targetWeightKg={tar?.weightKg ?? null}
            targetRepsMin={tar?.repsMin ?? null}
            targetRepsMax={tar?.repsMax ?? null}
            targetDurationS={tar?.durationS ?? null}
            targetDistanceM={tar?.distanceM ?? null}
            targetRpe={tar?.rpe ?? null}
            isRecord={indices.has(idx)}
            showRpe={showRpe}
            workoutExerciseId={workoutExerciseId}
            setNumber={(display[idx] as number) ?? idx + 1}
            onFocus={handleFocus}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.xs },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.xs, gap: space.sm },
  prevHeader: { flex: 1, minWidth: 0, textAlign: 'center' },
});
