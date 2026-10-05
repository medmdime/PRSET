import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import { cancelAnimation, ReduceMotion, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_HEIGHT } from '@/components/navigation/BannerSlot';
import { LogPastWorkoutSheet, type LogPastWorkoutSheetHandle } from '@/components/workout/LogPastWorkoutSheet';
import { hiddenProgress } from '@/domain/session-sheet';
import { useReturnToTabs } from '@/hooks/use-return-to-tabs';
import { haptics } from '@/lib/haptics';
import { useActiveWorkout } from '@/store/active-workout';
import { EASE_EXIT, SESSION_SHEET_REDUCED_MS, sessionSheetExitMs, sessionSheetSpring } from '@/theme/motion';

export interface PresentOptions {
  /**
   * "Log a past workout" (Historique's empty state, `?pastDate=1`): with no
   * workout in progress, opens the date sheet instead of the session.
   */
  past?: boolean;
}

interface WorkoutPresentationContextValue {
  /**
   * Where the session sheet is: 0 = docked on the tab bar, 1 = full, and
   * `hiddenProgress` (negative) = below the screen, where a session comes
   * from and where a discarded one goes. The one value every part of the
   * sheet derives from. Read and written with `.get()` / `.set()` only.
   */
  progress: SharedValue<number>;
  /**
   * While a discarded session leaves the screen: the progress it left from.
   * `null` the rest of the time. The sheet fades from there to the bottom.
   */
  exitFrom: SharedValue<number | null>;
  /** Scroll offset of the session list, kept on the UI thread for the header's edge. */
  listScrollY: SharedValue<number>;
  /** Height of the session header: the zone the sheet is dragged by. */
  sheetHeaderHeight: SharedValue<number>;
  /**
   * Open the sheet to full. The session lives in the tabs, so whatever is
   * open above them (a routine, a workout detail, the calendar) is closed
   * first — it would cover the session it has just started.
   */
  present: (opts?: PresentOptions) => void;
  /** Dock the sheet on the tab bar. */
  minimise: () => void;
  /**
   * Discard the session with its exit: the sheet slides down and fades, with
   * the workout still drawn in it, and only then `run` (which empties the
   * store: `abandon`, `cancelEdit`) is called. Should `run` fail and leave the
   * workout in place, the sheet comes back docked.
   */
  discard: (run: () => void | Promise<void>) => Promise<void>;
  /** The sheet is mounted and laid out: a movement asked for before that can start. */
  sheetReady: () => void;
  /** True while a workout is in progress: the sheet is on screen, docked or full. */
  isPresented: boolean;
}

const WorkoutPresentationContext = createContext<WorkoutPresentationContextValue | null>(null);

/** The longest a movement waits for the app to be idle before it starts (ms). */
const IDLE_WAIT_MS = 120;

function whenIdle(run: () => void): void {
  requestAnimationFrame(() => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: IDLE_WAIT_MS });
    else requestAnimationFrame(run);
  });
}

/** If the sheet never reports its layout, a movement that waits for it starts anyway after this long (ms). */
const READY_FALLBACK_MS = 600;

/**
 * State of the session sheet (`SessionSheet`, mounted above the tab
 * navigator). There is exactly one sheet and it exists as long as a workout
 * is in progress, so starting a workout twice can never stack two screens:
 * `present()` only moves the sheet that is already there.
 *
 * A workout that starts mounts the sheet below the screen. Its content is
 * heavy to mount, and a spring started in the same tick has run half its
 * course before the first frame of the sheet is drawn: so the movement waits
 * for the sheet to be laid out (`sheetReady`), then starts on a fresh frame.
 */
export function WorkoutPresentationProvider({ children }: { children: React.ReactNode }) {
  const progress = useSharedValue(0);
  const exitFrom = useSharedValue<number | null>(null);
  const listScrollY = useSharedValue(0);
  const sheetHeaderHeight = useSharedValue(0);
  const reduced = useReducedMotion();
  const hasWorkout = useActiveWorkout((s) => s.workout != null);
  const pastSheetRef = useRef<LogPastWorkoutSheetHandle>(null);
  const returnToTabs = useReturnToTabs();

  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const hidden = hiddenProgress({ screenHeight, topInset: insets.top, tabBarHeight: TAB_BAR_HEIGHT + insets.bottom });

  // The sheet is laid out and can be moved. A workout found in the store at
  // launch is shown docked at once: there is nothing to wait for.
  const ready = useRef(useActiveWorkout.getState().workout != null);
  // Where the sheet has to go as soon as it is ready.
  const pending = useRef<0 | 1 | null>(null);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  // One per workout: a start that was waiting for a sheet that is gone does nothing.
  const generation = useRef(0);

  const moveTo = useCallback(
    (target: 0 | 1) => {
      cancelAnimation(progress);
      // Reduced motion: a short, plain movement instead of the spring.
      if (reduced) progress.set(withTiming(target, { duration: SESSION_SHEET_REDUCED_MS, reduceMotion: ReduceMotion.Never }));
      else progress.set(withSpring(target, sessionSheetSpring()));
    },
    [progress, reduced],
  );

  const sheetReady = useCallback(() => {
    if (ready.current) return;
    if (fallback.current) clearTimeout(fallback.current);
    fallback.current = null;
    const session = generation.current;
    // Not in this frame: what the start of a workout sets off besides the
    // sheet (the screens under it make room for the docked bar, the list
    // mounts its rows) is still being drawn, and a movement started under it
    // loses its first frames. It starts when the app has a moment to itself,
    // and in any case within a few frames. Until then `present()` and
    // `minimise()` only change where the sheet will go.
    whenIdle(() => {
      if (session !== generation.current || ready.current) return;
      ready.current = true;
      const target = pending.current;
      pending.current = null;
      if (target != null) moveTo(target);
    });
  }, [moveTo]);

  const present = useCallback(
    (opts?: PresentOptions) => {
      if (opts?.past && !useActiveWorkout.getState().workout) {
        // No session to show yet: the date sheet starts it (and then calls present()).
        pastSheetRef.current?.open();
        return;
      }
      returnToTabs();
      if (!ready.current) {
        // The sheet is being mounted: it rises once it is there.
        haptics.light();
        pending.current = 1;
        return;
      }
      // The haptic marks a change of state, not a repeat of it.
      if (progress.get() < 0.5) haptics.light();
      moveTo(1);
    },
    [moveTo, progress, returnToTabs],
  );

  const minimise = useCallback(() => {
    if (!ready.current) {
      pending.current = 0;
      return;
    }
    if (progress.get() > 0.5) haptics.light();
    moveTo(0);
  }, [moveTo, progress]);

  const discard = useCallback(
    async (run: () => void | Promise<void>) => {
      if (ready.current && useActiveWorkout.getState().workout) {
        cancelAnimation(progress);
        const from = progress.get();
        const ms = sessionSheetExitMs(from, reduced);
        exitFrom.set(from);
        progress.set(withTiming(hidden, { duration: ms, easing: EASE_EXIT, reduceMotion: ReduceMotion.Never }));
        // The store is emptied once the sheet has left: until then the
        // workout is still drawn in it.
        await new Promise<void>((resolve) => setTimeout(resolve, ms));
      }
      try {
        await run();
      } finally {
        if (useActiveWorkout.getState().workout) {
          // Nothing was discarded after all: the session is still there.
          exitFrom.set(null);
          moveTo(0);
        }
      }
    },
    [exitFrom, hidden, moveTo, progress, reduced],
  );

  // A workout that starts appears below the screen and rises: to the dock, or
  // to full when the start flow calls present() — as soon as the sheet is
  // mounted. When the workout ends the sheet is gone.
  useEffect(
    () =>
      useActiveWorkout.subscribe((s, prev) => {
        if ((s.workout == null) === (prev.workout == null)) return;
        cancelAnimation(progress);
        progress.set(hidden);
        listScrollY.set(0);
        generation.current += 1;
        ready.current = false;
        pending.current = null;
        if (fallback.current) clearTimeout(fallback.current);
        fallback.current = null;
        if (s.workout == null) return;
        exitFrom.set(null);
        pending.current = 0;
        fallback.current = setTimeout(sheetReady, READY_FALLBACK_MS);
      }),
    [progress, exitFrom, listScrollY, hidden, sheetReady],
  );
  useEffect(
    () => () => {
      if (fallback.current) clearTimeout(fallback.current);
    },
    [],
  );

  const value = useMemo<WorkoutPresentationContextValue>(
    () => ({ progress, exitFrom, listScrollY, sheetHeaderHeight, present, minimise, discard, sheetReady, isPresented: hasWorkout }),
    [progress, exitFrom, listScrollY, sheetHeaderHeight, present, minimise, discard, sheetReady, hasWorkout],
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
