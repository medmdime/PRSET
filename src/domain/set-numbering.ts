import type { SetType } from '@/domain/enums';
import type { WorkoutSet } from '@/db/schema';

export function displayNumbers(sets: Pick<WorkoutSet, 'setType'>[]): (string | number)[] {
  let n = 1;
  return sets.map((s) => {
    if (s.setType === 'W') return 'W';
    const v = n;
    n += 1;
    return v;
  });
}
