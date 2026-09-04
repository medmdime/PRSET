import React, { createContext, useCallback, useContext } from 'react';
import { useRouter } from 'expo-router';

import { haptics } from '@/lib/haptics';

interface WorkoutPresentationContextValue {
  expand: () => void;
  minimise: () => void;
}

const WorkoutPresentationContext = createContext<WorkoutPresentationContextValue | null>(null);

// H-007: the logger is a native modal card (presentation: 'modal' in
// src/app/_layout.tsx). Minimise = native dismiss, expand = present again —
// no JS translate container, the platform animates the card natively.
export function WorkoutPresentationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const expand = useCallback(() => {
    // Banner tap presents /logger again (slide from bottom, natively).
    haptics.light();
    router.push('/logger');
  }, [router]);

  const minimise = useCallback(() => {
    // Pulling the card down, tapping ✕ or the hardware back natively
    // dismisses the modal; the workout stays active in the store and the
    // 56-pt banner (spring 'workoutBanner') takes over above the tab bar.
    haptics.light();
    try {
      router.dismiss();
    } catch {
      router.back();
    }
  }, [router]);

  return (
    <WorkoutPresentationContext.Provider value={{ expand, minimise }}>{children}</WorkoutPresentationContext.Provider>
  );
}

export function useWorkoutPresentation(): WorkoutPresentationContextValue {
  const v = useContext(WorkoutPresentationContext);
  if (!v) throw new Error('Missing WorkoutPresentationProvider');
  return v;
}
