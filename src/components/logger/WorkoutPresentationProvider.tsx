import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Gesture, type GestureType } from 'react-native-gesture-handler';
import { cancelAnimation, ReduceMotion, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';
import { useActiveWorkout } from '@/store/active-workout';
import { sessionSheetSpring } from '@/theme/motion';

export interface PresentOptions {
  /** Past-log deep link (`?pastDate=1`): open the date sheet when there is no workout. */
  past?: boolean;
}

interface WorkoutPresentationContextValue {
  /**
   * Where the session sheet is: 0 = docked on the tab bar, 1 = full. The one
   * value every part of the sheet derives from. Read and written with
   * `.get()` / `.set()` only.
   */
  progress: SharedValue<number>;
  /** Scroll offset of the session list, kept on the UI thread for the sheet gesture. */
  listScrollY: SharedValue<number>;
  /** True while the finger is moving the sheet; the list does not scroll meanwhile. */
  sheetDragging: SharedValue<boolean>;
  /** Height of the session header: a drag that starts on it always moves the sheet. */
  sheetHeaderHeight: SharedValue<number>;
  /** The list's native scroll gesture, so the sheet's pan can run alongside it. */
  listGesture: GestureType;
  /** Open the sheet to full. */
  present: (opts?: PresentOptions) => void;
  /** Dock the sheet on the tab bar. */
  minimise: () => void;
  /** True while a workout is in progress: the sheet is on screen, docked or full. */
  isPresented: boolean;
  /** Set by present({ past: true }) with no active workout; cleared after the sheet opens. */
  pastRequest: boolean;
  clearPastRequest: () => void;
}

const WorkoutPresentationContext = createContext<WorkoutPresentationContextValue | null>(null);

/** Duration of the fallback movement when the system asks for reduced motion. */
const REDUCED_MOTION_MS = 200;

/**
 * State of the session sheet (`SessionSheet`, mounted above the tab
 * navigator). There is exactly one sheet and it exists as long as a workout
 * is in progress, so starting a workout twice can never stack two screens:
 * `present()` only moves the sheet that is already there.
 */
export function WorkoutPresentationProvider({ children }: { children: React.ReactNode }) {
  const progress = useSharedValue(0);
  const listScrollY = useSharedValue(0);
  const sheetDragging = useSharedValue(false);
  const sheetHeaderHeight = useSharedValue(0);
  const listGesture = useMemo(() => Gesture.Native(), []);
  const reduced = useReducedMotion();
  const hasWorkout = useActiveWorkout((s) => s.workout != null);
  const [pastRequest, setPastRequest] = useState(false);

  const moveTo = useCallback(
    (target: 0 | 1) => {
      cancelAnimation(progress);
      // Reduced motion: a short, plain movement instead of the spring.
      if (reduced) progress.set(withTiming(target, { duration: REDUCED_MOTION_MS, reduceMotion: ReduceMotion.Never }));
      else progress.set(withSpring(target, sessionSheetSpring()));
    },
    [progress, reduced],
  );

  const present = useCallback(
    (opts?: PresentOptions) => {
      if (opts?.past && !useActiveWorkout.getState().workout) setPastRequest(true);
      // The haptic marks a change of state, not a repeat of it.
      if (progress.get() < 0.5) haptics.light();
      moveTo(1);
    },
    [moveTo, progress],
  );

  const minimise = useCallback(() => {
    if (progress.get() > 0.5) haptics.light();
    moveTo(0);
  }, [moveTo, progress]);

  const clearPastRequest = useCallback(() => setPastRequest(false), []);

  // A workout that starts appears docked; the start flow calls present()
  // right after and the sheet rises from the bar. When the workout ends the
  // sheet is gone, and the next one starts docked again.
  useEffect(
    () =>
      useActiveWorkout.subscribe((s, prev) => {
        if ((s.workout == null) === (prev.workout == null)) return;
        cancelAnimation(progress);
        progress.set(0);
        sheetDragging.set(false);
        listScrollY.set(0);
        if (s.workout == null) setPastRequest(false);
      }),
    [progress, sheetDragging, listScrollY],
  );

  const value = useMemo<WorkoutPresentationContextValue>(
    () => ({
      progress,
      listScrollY,
      sheetDragging,
      sheetHeaderHeight,
      listGesture,
      present,
      minimise,
      isPresented: hasWorkout,
      pastRequest,
      clearPastRequest,
    }),
    [progress, listScrollY, sheetDragging, sheetHeaderHeight, listGesture, present, minimise, hasWorkout, pastRequest, clearPastRequest],
  );

  return <WorkoutPresentationContext.Provider value={value}>{children}</WorkoutPresentationContext.Provider>;
}

export function useWorkoutPresentation(): WorkoutPresentationContextValue {
  const v = useContext(WorkoutPresentationContext);
  if (!v) throw new Error('Missing WorkoutPresentationProvider');
  return v;
}
