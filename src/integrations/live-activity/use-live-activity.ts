// Wires the T-016 timer store to the OS surface (T-114 plan step 4).
//
// - Timer start → `surface.start`, ±15 s → `surface.update`, skip/end → `surface.end`.
// - OS actions → store `adjust(+15)` / `skip`.
// - Unmount (app kill) → `surface.end` so no orphan activity lingers.
// - The surface never throws into the timer: `syncTimerToSurface` swallows.
// Mounted once in `src/app/_layout.tsx`.

import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { resolveExercise } from '@/catalog/index';
import { useLocale } from '@/lib/locale';
import { useActiveWorkout } from '@/store/active-workout';
import { useTimer } from '@/store/timer';

import { routeSurfaceAction, syncTimerToSurface, toLiveTimerState } from './bridge';
import { getTimerSurface } from './select';
import type { LiveTimerState } from './types';

function formatNextValue(weightKg: number | null | undefined, reps: number | null | undefined): string {
  if (weightKg != null && reps != null) return `${String(weightKg).replace('.', ',')} × ${reps}`;
  if (reps != null) return `${reps}`;
  if (weightKg != null) return `${String(weightKg).replace('.', ',')} kg`;
  return '';
}

export function useLiveActivity(): void {
  const { t } = useTranslation();
  const locale = useLocale();
  const active = useTimer((s) => s.active);
  const prevRef = useRef<LiveTimerState | null>(null);

  useEffect(() => {
    const surface = getTimerSurface();
    return surface.onAction((action) => {
      void routeSurfaceAction(action, {
        extend: () => useTimer.getState().adjust(15),
        skip: () => useTimer.getState().skip(),
      });
    });
  }, []);

  useEffect(() => {
    const surface = getTimerSurface();
    if (!active) {
      const prev = prevRef.current;
      prevRef.current = null;
      void syncTimerToSurface(prev, null, surface);
      return;
    }
    let exerciseName = active.exerciseId;
    try {
      exerciseName = resolveExercise(active.exerciseId, [], locale)?.name ?? active.exerciseId;
    } catch {
      // Keep the raw id: the surface must never break the timer.
    }
    const workout = useActiveWorkout.getState().workout;
    const block = workout?.exercises.find((e) => e.id === active.workoutExerciseId);
    const nextSet = block?.sets[active.setNumber];
    const nextLabel = t('workout.timer.nextSet', {
      n: active.setNumber + 1,
      value: formatNextValue(nextSet?.weightKg, nextSet?.reps),
    });
    const next = toLiveTimerState(active, exerciseName, nextLabel);
    const prev = prevRef.current;
    prevRef.current = next;
    void syncTimerToSurface(prev, next, surface);
  }, [active, locale, t]);

  useEffect(() => {
    return () => {
      prevRef.current = null;
      void getTimerSurface().end();
    };
  }, []);
}
