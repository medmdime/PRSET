/** Calendar helpers (spec 06 §6.4): volume intensity steps and day-dot size. */

/** Volume intensity over monthly quintiles: 5 steps 0–4 (spec 06 §6.4). */
export function intensityOf(volume: number, quintiles: number[]): number {
  if (volume <= 0) return 0;
  if (volume >= (quintiles[3] ?? 0)) return 4;
  if (volume >= (quintiles[2] ?? 0)) return 3;
  if (volume >= (quintiles[1] ?? 0)) return 2;
  if (volume >= (quintiles[0] ?? 0)) return 1;
  return 0;
}

/** Day dot diameter 6–12 pt over the 5 intensity steps (spec 06 §6.4). */
export function calendarDotSize(intensity: number): number {
  return 6 + intensity * 1.5;
}
