import React from 'react';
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
import type { ExerciseView } from '@/catalog/types';

import { SetRow } from './SetRow';
import { space } from '@/theme/tokens';

export function SetTable({
  workoutExerciseId,
  exerciseId,
  view,
  sets,
  targets,
}: {
  workoutExerciseId: string;
  exerciseId: string;
  view: ExerciseView | null;
  sets: WorkoutSet[];
  targets: Record<string, { setId: string; weightKg?: number | null; repsMin?: number | null; repsMax?: number | null; durationS?: number | null; distanceM?: number | null; rpe?: number | null }[]>;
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
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {cols.map((c) => (
          <Text key={c.key} variant="micro" tone="t2" style={{ width: c.width, textAlign: 'center' }}>
            {t(c.label)}
          </Text>
        ))}
      </View>
      {sets.map((s, idx) => {
        const prev = previous[idx] ?? null;
        const tarList = targets[workoutExerciseId] ?? [];
        const tar = tarList[idx] ?? null;
        return (
          <SetRow
            key={s.id}
            set={s}
            index={idx}
            displayIndex={display[idx] as string | number}
            measureType={view?.measureType ?? 'weight_reps'}
            previous={prev}
            target={tar}
            isRecord={indices.has(idx)}
            showRpe={showRpe}
            workoutExerciseId={workoutExerciseId}
            setNumber={(display[idx] as number) ?? idx + 1}
            onFocus={(field) => {
              // getState, not a subscription: the table stays out of the
              // focus render path (flush-before-switch lives in the store).
              const ui = useLoggerUi.getState();
              const cur = ui.focusedField;
              if (cur?.setId === s.id && cur?.field === field) ui.blur();
              else ui.setFocus({ setId: s.id, field });
            }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.xs },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.xs, gap: space.sm },
});
