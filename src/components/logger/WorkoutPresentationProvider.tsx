import React, { createContext, useContext, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { spring } from '@/theme/motion';

interface WorkoutPresentationContextValue {
  progress: ReturnType<typeof useSharedValue<number>>;
  expand: () => void;
  minimise: () => void;
}

const WorkoutPresentationContext = createContext<WorkoutPresentationContextValue | null>(null);

export function WorkoutPresentationProvider({ children }: { children: React.ReactNode }) {
  const progress = useSharedValue(0);
  const router = useRouter();

  const expand = useCallback(() => {
    progress.set(withSpring(1, spring('workoutBanner')));
    router.push('/logger' as never);
  }, [progress, router]);

  // Hoisted so the worklet never creates an arrow: scheduleOnRN takes this stable ref.
  const back = useCallback(() => {
    router.back();
  }, [router]);

  const minimise = useCallback(() => {
    // router.back() runs after the spring settles so the exit is a single gesture.
    progress.set(
      withSpring(0, spring('workoutBanner'), (finished) => {
        if (finished) scheduleOnRN(back);
      }),
    );
  }, [progress, back]);

  return (
    <WorkoutPresentationContext.Provider value={{ progress, expand, minimise }}>{children}</WorkoutPresentationContext.Provider>
  );
}

export function useWorkoutPresentation(): WorkoutPresentationContextValue {
  const v = useContext(WorkoutPresentationContext);
  if (!v) throw new Error('Missing WorkoutPresentationProvider');
  return v;
}
