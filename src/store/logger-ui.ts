import { create } from 'zustand';

import { kgToUnit } from '@/domain/calc';
import { digitsFromDuration, formatDigitsToMSS } from '@/domain/keypad';
import { toggleSupersetPick as togglePick } from '@/domain/supersets';
import { kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { getSettings } from '@/store/settings';
import { useActiveWorkout } from '@/store/active-workout';

export type FocusedField = { setId: string; field: 'weight' | 'reps' | 'duration' | 'distance' | 'rpe' } | null;

/** In-place superset selection (spec 03 §3.9): source block + picked others. */
export interface SupersetPick {
  sourceId: string;
  selected: string[];
}

const STALE_DISMISSED_KEY = 'logger.staleDismissedAt';

interface LoggerUiState {
  focusedField: FocusedField;
  draft: string;
  /** When the "still training" stale-workout action was last tapped (MMKV-persisted). */
  staleDismissedAt: number | null;
  /** In-place superset selection; null when not picking (spec 03 §3.9). */
  supersetPick: SupersetPick | null;
  setFocus: (f: FocusedField) => void;
  blur: () => void;
  setDraft: (d: string) => void;
  dismissStale: () => void;
  startSupersetPick: (sourceId: string) => void;
  toggleSupersetPick: (id: string) => void;
  cancelSupersetPick: () => void;
}

function formatWeightDraft(kg: number): string {
  const unit = getSettings().weightUnit;
  const v = kgToUnit(kg, unit);
  const fixed = v.toFixed(2);
  const trimmed = fixed.replace(/0+$/, '').replace(/\.$/, '');
  const withComma = trimmed.replace('.', ',');
  return withComma === '' ? '0' : withComma;
}

function formatDistanceDraft(m: number): string {
  const km = m / 1000;
  const fixed = km.toFixed(2);
  const trimmed = fixed.replace(/0+$/, '').replace(/\.$/, '');
  return trimmed.replace('.', ',');
}

function formatDurationDraft(s: number): string {
  const digits = digitsFromDuration(s);
  return formatDigitsToMSS(digits);
}

function draftForField(set: { weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null }, field: FocusedField): string {
  if (!set || !field) return '';
  switch (field.field) {
    case 'weight':
      return set.weightKg != null ? formatWeightDraft(set.weightKg) : '';
    case 'reps':
      return set.reps != null ? String(set.reps) : '';
    case 'distance':
      return set.distanceM != null ? formatDistanceDraft(set.distanceM) : '';
    case 'duration':
      return set.durationS != null ? digitsFromDuration(set.durationS) : '';
    case 'rpe':
      return set.rpe != null ? String(set.rpe).replace('.', ',') : '';
    default:
      return '';
  }
}

export const useLoggerUi = create<LoggerUiState>((set) => ({
  focusedField: null,
  draft: '',
  staleDismissedAt: kvGetJSON<number | null>(STALE_DISMISSED_KEY, null),
  supersetPick: null,
  setFocus: (focusedField) => {
    if (!focusedField) {
      set({ focusedField: null, draft: '' });
      return;
    }
    const workout = useActiveWorkout.getState().workout;
    const all = workout?.exercises.flatMap((e) => e.sets) ?? [];
    const target = all.find((s) => s.id === focusedField.setId) as unknown as { weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null } | undefined;
    const draft = target ? draftForField(target, focusedField) : '';
    set({ focusedField, draft });
  },
  blur: () => set({ focusedField: null, draft: '' }),
  setDraft: (draft) => set({ draft }),
  dismissStale: () => {
    const at = Date.now();
    kvSetJSON(STALE_DISMISSED_KEY, at);
    set({ staleDismissedAt: at });
  },
  startSupersetPick: (sourceId) => set({ supersetPick: { sourceId, selected: [] } }),
  toggleSupersetPick: (id) =>
    set((s) => {
      if (!s.supersetPick || id === s.supersetPick.sourceId) return s;
      return { supersetPick: { sourceId: s.supersetPick.sourceId, selected: togglePick(s.supersetPick.selected, id) } };
    }),
  cancelSupersetPick: () => set({ supersetPick: null }),
}));

export { formatWeightDraft, formatDistanceDraft, formatDurationDraft };
