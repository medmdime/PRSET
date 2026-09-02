export function defaultTitleKey(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 12) return 'workout.defaultTitleMorning';
  if (h < 17) return 'workout.defaultTitleNoon';
  return 'workout.defaultTitleEvening';
}
