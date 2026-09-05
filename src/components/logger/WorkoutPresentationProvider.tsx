import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';
import { useActiveWorkout } from '@/store/active-workout';
import { spring } from '@/theme/motion';

export interface PresentOptions {
  /** Past-log deep link (`?pastDate=1`): open the date sheet when there is no workout. */
  past?: boolean;
}

interface WorkoutPresentationContextValue {
  /** 0 = mini floating card, 1 = full-screen modal. Driven only with .get()/.set(). */
  progress: SharedValue<number>;
  /** Show the overlay full-screen. Idempotent: a no-op while already full. */
  present: (opts?: PresentOptions) => void;
  /** Shrink the overlay to the mini floating card. */
  minimise: () => void;
  /** True while the overlay is on screen (a workout is active and was presented). */
  isPresented: boolean;
  /** Set once the overlay first reaches full: later expands morph out of the
   * mini card instead of sliding up from the screen bottom (K-004). Reset
   * whenever the overlay hides. Driven only with .get()/.set(). */
  presentedOnce: SharedValue<boolean>;
  /** Set by present({ past: true }) with no active workout; cleared after the sheet opens. */
  pastRequest: boolean;
  clearPastRequest: () => void;
}

const WorkoutPresentationContext = createContext<WorkoutPresentationContextValue | null>(null);

// I-001: the logger is ONE modal component (`WorkoutOverlay`, mounted in
// `(tabs)/_layout.tsx`) with two states — full (progress 1) and a floating
// mini card (progress 0, Apple Music mini-player pattern). There is no
// `/logger` push in the normal flow anymore, so starting a workout twice can
// never stack two logger pages: present() while full is a no-op.
export function WorkoutPresentationProvider({ children }: { children: React.ReactNode }) {
  const progress = useSharedValue(0);
  const presentedOnce = useSharedValue(false);
  const reduced = useReducedMotion();
  const workout = useActiveWorkout((s) => s.workout);
  // Cold start with a hydrated workout opens as the mini card (the old
  // banner-takeover behaviour); every start flow calls present() right after
  // and takes it full.
  const [presented, setPresented] = useState(() => useActiveWorkout.getState().workout != null);
  const [pastRequest, setPastRequest] = useState(false);

  const animateTo = useCallback(
    (target: number) => {
      if (reduced) progress.set(withTiming(target, { duration: 200 }));
      else progress.set(withSpring(target, spring('ui')));
    },
    [progress, reduced],
  );

  const present = useCallback(
    (opts?: PresentOptions) => {
      if (opts?.past && !useActiveWorkout.getState().workout) setPastRequest(true);
      // Idempotent on state (no second presentation, no second haptic — the
      // double-page bug made impossible) but the spring always runs: after a
      // rubber-banded drag past 1 the overlay must settle back exactly on 1
      // (I-018).
      const alreadyFull = progress.get() > 0.99 && presented;
      setPresented(true);
      if (!alreadyFull) haptics.light();
      animateTo(1);
    },
    [animateTo, presented, progress],
  );

  const minimise = useCallback(() => {
    if (!presented) return;
    if (progress.get() > 0.01) haptics.light();
    animateTo(0);
  }, [animateTo, presented, progress]);

  const clearPastRequest = useCallback(() => setPastRequest(false), []);

  // A newly started workout appears as the mini card until present() takes
  // it full. Finishing/abandoning hides the overlay and resets the progress.
  useEffect(
    () =>
      useActiveWorkout.subscribe((s, prev) => {
        if (s.workout != null && prev.workout == null) {
          // A fresh workout always starts from mini; the start flow's
          // present() then springs it full (never an instant pop-in).
          // K-004: a new workout gets a bottom slide-up on first present.
          progress.set(0);
          presentedOnce.set(false);
          setPresented(true);
        } else if (s.workout == null && prev.workout != null) {
          setPresented(false);
          setPastRequest(false);
          progress.set(0);
          presentedOnce.set(false);
        }
      }),
    [progress, presentedOnce],
  );

  const value: WorkoutPresentationContextValue = {
    progress,
    present,
    minimise,
    isPresented: presented && workout != null,
    presentedOnce,
    pastRequest,
    clearPastRequest,
  };

  return <WorkoutPresentationContext.Provider value={value}>{children}</WorkoutPresentationContext.Provider>;
}

export function useWorkoutPresentation(): WorkoutPresentationContextValue {
  const v = useContext(WorkoutPresentationContext);
  if (!v) throw new Error('Missing WorkoutPresentationProvider');
  return v;
}
