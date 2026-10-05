// The finish flow (spec 03 §3.10): « Terminer » → unvalidated-sets dialog →
// summary. One function for every entry point (session header, "forgotten
// workout" sheet), pure TypeScript so the workflow tests drive it on the real
// stores with a fake dialog and a fake navigation.
//
// Two guarantees:
//   1. Re-entrancy: while a run is waiting (dialog on screen, sets being
//      validated) another press does nothing — no second dialog, no second
//      summary.
//   2. One summary: while the summary is open, or was asked for a moment ago
//      and is still mounting, the flow does not open another one.

import { useActiveWorkout } from '@/store/active-workout';

export type UnvalidatedChoice = 'validateAll' | 'removeThem' | 'continue';

export interface FinishFlowDeps {
  /** Shows the unvalidated-sets dialog for `count` sets and resolves with the answer. */
  ask: (count: number) => Promise<UnvalidatedChoice>;
  /** Navigates to the summary. Called at most once per run. */
  openSummary: () => void;
}

/** 'opened' = the summary was opened; 'cancelled' = "continue the workout"; 'ignored' = nothing to do or already in progress. */
export type FinishFlowResult = 'opened' | 'cancelled' | 'ignored';

/** How long a requested summary counts as open before its screen reports in. */
const MOUNT_GRACE_MS = 1000;

let running = false;
let summaryMounted = false;
let requestedAt: number | null = null;

/** The summary screen reports its presence: mounted → true, unmounted → false. */
export function setSummaryMounted(mounted: boolean): void {
  summaryMounted = mounted;
  if (!mounted) requestedAt = null;
}

/** True while the summary is on screen or was just asked for. */
export function isSummaryOpen(): boolean {
  if (summaryMounted) return true;
  return requestedAt != null && Date.now() - requestedAt < MOUNT_GRACE_MS;
}

/**
 * Opens the summary unless it is already open. The single place that
 * navigates to it, so it can never be stacked twice.
 */
export function openSummaryOnce(open: () => void): boolean {
  if (isSummaryOpen()) return false;
  requestedAt = Date.now();
  open();
  return true;
}

export async function runFinishFlow(deps: FinishFlowDeps): Promise<FinishFlowResult> {
  if (running || isSummaryOpen()) return 'ignored';
  if (!useActiveWorkout.getState().workout) return 'ignored';
  running = true;
  try {
    const count = await useActiveWorkout.getState().countUnvalidated();
    if (count > 0) {
      const choice = await deps.ask(count);
      if (choice === 'continue') return 'cancelled';
      // The workout may have gone while the dialog was up (abandoned from a widget).
      if (!useActiveWorkout.getState().workout) return 'ignored';
      if (choice === 'validateAll') await useActiveWorkout.getState().validateAll();
      else await useActiveWorkout.getState().dropUnvalidated();
    } else {
      // Nothing to validate. Rows left blank are not performances: they are
      // dropped when the workout is saved, without a question.
      await useActiveWorkout.getState().dropUnvalidated();
    }
    if (!useActiveWorkout.getState().workout) return 'ignored';
    useActiveWorkout.getState().prepareSummary();
    return openSummaryOnce(deps.openSummary) ? 'opened' : 'ignored';
  } finally {
    running = false;
  }
}

/** Test seam: back to "no flow running, no summary open". */
export function __resetFinishFlowForTests(): void {
  running = false;
  summaryMounted = false;
  requestedAt = null;
}
