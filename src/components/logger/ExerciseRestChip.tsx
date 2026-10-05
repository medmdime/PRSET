import React, { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { RestQuickSetSheet, type RestQuickSetHandle } from '@/components/logger/RestQuickSetSheet';
import { Chip } from '@/components/ui/Chip';
import { IconTimer } from '@/components/ui/icons';
import { db } from '@/db/client';
import { getExercisePrefs } from '@/db/repo/exercises';
import { formatChrono } from '@/domain/calc';
import { resolveRestDuration } from '@/domain/rest-duration';
import { useActiveWorkout } from '@/store/active-workout';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * « Repos 2:00 » in the header of an exercise block: the rest this exercise
 * gets after each set, and the way to change it (the rest sheet). The value is
 * the one the timer will use — `resolveRestDuration`, nothing of its own.
 */
export function ExerciseRestChip({ workoutExerciseId, exerciseId }: { workoutExerciseId: string; exerciseId: string }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const sheetRef = useRef<RestQuickSetHandle>(null);
  const override = useActiveWorkout((s) => s.restOverrides[workoutExerciseId] ?? null);
  const blockRest = useActiveWorkout((s) => s.workout?.exercises.find((e) => e.id === workoutExerciseId)?.restSeconds ?? null);
  const globalS = useSettings((s) => s.restDefaultS);
  // The preference only counts while the session has no value of its own; the
  // sheet always sets one, so reading it again when `override` changes is enough.
  const pref = useMemo(() => {
    if (override != null) return null;
    try {
      return getExercisePrefs(db, exerciseId)?.restSeconds ?? null;
    } catch {
      return null;
    }
  }, [exerciseId, override]);
  const totalS = resolveRestDuration(override, blockRest, pref, globalS);
  return (
    <>
      <Chip
        label={t('workout.block.rest', { time: formatChrono(totalS) })}
        size="sm"
        leading={<IconTimer size={14} color={c.t2} />}
        onPress={() => sheetRef.current?.present()}
      />
      <RestQuickSetSheet ref={sheetRef} workoutExerciseId={workoutExerciseId} exerciseId={exerciseId} currentTotal={totalS} />
    </>
  );
}
