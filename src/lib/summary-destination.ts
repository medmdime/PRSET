/**
 * Where the summary save flow lands (spec 03 §3.10b save sequence).
 * Records → celebration; no records → the saved workout's detail
 * (logger stack dismissed first); no id → the Séance hub.
 */
export type SummaryDestination =
  | { route: 'celebration'; workoutId: string }
  | { route: 'detail'; workoutId: string }
  | { route: 'hub' };

export function summaryDestination(recordCount: number, workoutId: string | null | undefined): SummaryDestination {
  if (workoutId != null && workoutId !== '' && recordCount > 0) return { route: 'celebration', workoutId };
  if (workoutId != null && workoutId !== '') return { route: 'detail', workoutId };
  return { route: 'hub' };
}
