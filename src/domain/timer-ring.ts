export function platesRemaining(elapsedS: number, totalS: number): number {
  if (totalS <= 0) return 0;
  const clampedElapsed = Math.max(0, Math.min(elapsedS, totalS));
  const removed = Math.floor((clampedElapsed / totalS) * 5);
  return Math.max(0, Math.min(5, 5 - removed));
}

export function progress(elapsedS: number, totalS: number): number {
  if (totalS <= 0) return 0;
  return Math.max(0, Math.min(1, elapsedS / totalS));
}
