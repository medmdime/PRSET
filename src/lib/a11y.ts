import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReduceTransparency(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceTransparencyEnabled?.().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceTransparencyChanged', setReduce) as unknown as { remove: () => void } | undefined;
    return () => {
      const r = sub as unknown as { remove: () => void } | undefined;
      r?.remove();
    };
  }, []);
  return reduce;
}
