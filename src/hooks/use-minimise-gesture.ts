import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { spring, projectToAnchor, DRAG_HYSTERESIS_PT } from '@/theme/motion';

// F-010 §3: the minimise/expand header gesture extracted out of the logger route.
// The header follows the finger 1:1 (translateY = dy in pt); on release the
// velocity decides the anchor via projectToAnchor. The top radii stay static
// at 24 (sheet token) — animating border radii re-lays-out every frame.
// G-058: the Pan chain is built once (useMemo) so the GestureDetector does not
// get a new gesture object every render; height comes from
// useWindowDimensions so rotation re-measures without a stale snapshot.
export function useMinimiseGesture(progress: SharedValue<number>, minimise: () => void) {
  const { height: SCREEN_H } = useWindowDimensions();
  const animatedContainer = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * SCREEN_H }],
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden' as const,
  }));
  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])
        .onUpdate((e) => {
          const dy = Math.max(0, e.translationY);
          progress.set(1 - dy / SCREEN_H);
        })
        .onEnd((e) => {
          const dy = Math.max(0, (1 - progress.get()) * SCREEN_H);
          const target = projectToAnchor(dy, e.velocityY, [0, SCREEN_H]);
          if (target === SCREEN_H) scheduleOnRN(minimise);
          else progress.set(withSpring(1, spring('workoutBanner', { velocity: -e.velocityY / SCREEN_H })));
        }),
    [progress, minimise, SCREEN_H],
  );
  return { animatedContainer, gesture };
}
