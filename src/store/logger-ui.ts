import { create } from 'zustand';

import { kgToUnit, unitToKg } from '@/domain/calc';
import { digitsFromDuration, durationFromDigits, formatDigitsToMSS, parseDraft } from '@/domain/keypad';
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
  /**
   * True from the moment a field holding a value is focused until its draft
   * is edited: the next key replaces the value (see `applyKey`).
   */
  pristine: boolean;
  /** When the "still training" stale-workout action was last tapped (MMKV-persisted). */
  staleDismissedAt: number | null;
  /** In-place superset selection; null when not picking (spec 03 §3.9). */
  supersetPick: SupersetPick | null;
  setFocus: (f: FocusedField) => void;
  blur: () => void;
  setDraft: (d: string) => void;
  /**
   * G-058: keystrokes only touch `draft` (NumericKeyboard subscribes to it);
   * the parsed value is written to the workout store here — on focus switch,
   * on blur (covers BackHandler + pan-dismiss) and from handleNext. No-op
   * when the draft still formats to the stored value.
   */
  flushDraft: () => Promise<void>;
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

type DraftSet = { weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null };

function draftForField(set: DraftSet, field: FocusedField): string {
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

/** Inverse of draftForField: the workout-store patch for a draft string. */
function patchForDraft(field: NonNullable<FocusedField>['field'], draft: string): Partial<DraftSet> {
  if (field === 'weight') {
    const n = parseDraft(draft);
    return { weightKg: n == null ? null : unitToKg(n, getSettings().weightUnit) };
  }
  if (field === 'reps') {
    const n = draft ? parseInt(draft, 10) : null;
    return { reps: n == null || Number.isNaN(n) ? null : n };
  }
  if (field === 'distance') {
    const n = parseDraft(draft);
    return { distanceM: n == null ? null : Math.round(n * 1000) };
  }
  if (field === 'duration') {
    return { durationS: durationFromDigits(draft) };
  }
  const n = parseDraft(draft);
  return { rpe: n };
}

export const useLoggerUi = create<LoggerUiState>((set, get) => ({
  focusedField: null,
  draft: '',
  pristine: false,
  staleDismissedAt: kvGetJSON<number | null>(STALE_DISMISSED_KEY, null),
  supersetPick: null,
  setFocus: (focusedField) => {
    // Commit the previous field's keystrokes before switching focus.
    if (get().focusedField) void get().flushDraft();
    if (!focusedField) {
      set({ focusedField: null, draft: '', pristine: false });
      return;
    }
    const workout = useActiveWorkout.getState().workout;
    const all = workout?.exercises.flatMap((e) => e.sets) ?? [];
    const target = all.find((s) => s.id === focusedField.setId) as unknown as DraftSet | undefined;
    const draft = target ? draftForField(target, focusedField) : '';
    set({ focusedField, draft, pristine: draft !== '' });
  },
  blur: () => {
    // Covers the BackHandler, the validate-without-next path and the
    // pan-down dismiss (which calls blur through runOnJS).
    if (get().focusedField) void get().flushDraft();
    set({ focusedField: null, draft: '', pristine: false });
  },
  setDraft: (draft) => set({ draft, pristine: false }),
  flushDraft: async () => {
    const { focusedField, draft } = get();
    if (!focusedField) return;
    const workout = useActiveWorkout.getState().workout;
    const all = workout?.exercises.flatMap((e) => e.sets) ?? [];
    const target = all.find((s) => s.id === focusedField.setId) as unknown as DraftSet | undefined;
    if (!target) return;
    if (draft === draftForField(target, focusedField)) return;
    await useActiveWorkout.getState().updateSet(focusedField.setId, patchForDraft(focusedField.field, draft) as never);
  },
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
