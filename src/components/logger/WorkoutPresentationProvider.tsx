import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { Gesture, type GestureType } from 'react-native-gesture-handler';
import { cancelAnimation, ReduceMotion, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { LogPastWorkoutSheet, type LogPastWorkoutSheetHandle } from '@/components/workout/LogPastWorkoutSheet';
import { useReturnToTabs } from '@/hooks/use-return-to-tabs';
import { haptics } from '@/lib/haptics';
import { useActiveWorkout } from '@/store/active-workout';
import { sessionSheetSpring } from '@/theme/motion';

export interface PresentOptions {
  /**
   * "Log a past workout" (Historique's empty state, `?pastDate=1`): with no
   * workout in progress, opens the date sheet instead of the session.
   */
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
  /**
   * Open the sheet to full. The session lives in the tabs, so whatever is
   * open above them (a routine, a workout detail, the calendar) is closed
   * first — it would cover the session it has just started.
   */
  present: (opts?: PresentOptions) => void;
  /** Dock the sheet on the tab bar. */
  minimise: () => void;
  /** True while a workout is in progress: the sheet is on screen, docked or full. */
  isPresented: boolean;
  /**
   * @deprecated Always false. The date sheet of "log a past workout" used to
   * be mounted on request by the session content and presented in the same
   * commit, which the native sheet did not survive; it is now mounted once
   * here and opened by `present({ past: true })`.
   */
  pastRequest: boolean;
  /** @deprecated No-op, see `pastRequest`. */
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
  const pastSheetRef = useRef<LogPastWorkoutSheetHandle>(null);
  const returnToTabs = useReturnToTabs();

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
      if (opts?.past && !useActiveWorkout.getState().workout) {
        // No session to show yet: the date sheet starts it (and then calls present()).
        pastSheetRef.current?.open();
        return;
      }
      returnToTabs();
      // The haptic marks a change of state, not a repeat of it.
      if (progress.get() < 0.5) haptics.light();
      moveTo(1);
    },
    [moveTo, progress, returnToTabs],
  );

  const minimise = useCallback(() => {
    if (progress.get() > 0.5) haptics.light();
    moveTo(0);
  }, [moveTo, progress]);

  const clearPastRequest = useCallback(() => {}, []);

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
      pastRequest: false,
      clearPastRequest,
    }),
    [progress, listScrollY, sheetDragging, sheetHeaderHeight, listGesture, present, minimise, hasWorkout, clearPastRequest],
  );

  return (
    <WorkoutPresentationContext.Provider value={value}>
      {children}
      {/* Mounted once, for the whole life of the app: a native sheet has to be
          on screen before it is asked to open. */}
      <LogPastWorkoutSheet ref={pastSheetRef} />
    </WorkoutPresentationContext.Provider>
  );
}

export function useWorkoutPresentation(): WorkoutPresentationContextValue {
  const v = useContext(WorkoutPresentationContext);
  if (!v) throw new Error('Missing WorkoutPresentationProvider');
  return v;
}
