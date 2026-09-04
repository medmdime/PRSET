import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';

// I-001: the `/logger` route stays only for deep links (`prset://logger`,
// `?pastDate=1`): it presents the single overlay component and renders
// nothing, redirecting to the hub. The normal flow never pushes here.
export default function LoggerDeepLink() {
  const router = useRouter();
  const { pastDate } = useLocalSearchParams<{ pastDate?: string }>();
  const { present } = useWorkoutPresentation();

  useEffect(() => {
    if (pastDate === '1') present({ past: true });
    else present();
    router.replace('/(tabs)/(workout)/workout');
  }, [pastDate, present, router]);

  return null;
}
