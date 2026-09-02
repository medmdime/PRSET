import { create } from 'zustand';

import { kgToUnit } from '@/domain/calc';
import { getSettings } from '@/store/settings';
import { useActiveWorkout } from '@/store/active-workout';

export type FocusedField = { setId: string; field: 'weight' | 'reps' | 'duration' | 'distance' | 'rpe' } | null;

interface LoggerUiState {
  focusedField: FocusedField;
  draft: string;
  pendingUndo: { setId: string; timeout: ReturnType<typeof setTimeout> } | null;
  setFocus: (f: FocusedField) => void;
  blur: () => void;
  setDraft: (d: string) => void;
  nextField: () => void;
  prevField: () => void;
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

function digitsFromDuration(totalS: number): string {
  const m = Math.floor(totalS / 60);
  const sec = totalS % 60;
  const str = `${m}${String(sec).padStart(2, '0')}`;
  return str.replace(/^0+/, '') || '0';
}

function formatDigitsToMSS(digits: string): string {
  if (!digits || digits === '0') return '0:00';
  const clean = digits.replace(/^0+/, '') || '0';
  if (clean.length <= 2) return `0:${clean.padStart(2, '0')}`;
  const sec = clean.slice(-2);
  const min = clean.slice(0, -2);
  return `${min}:${sec}`;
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

export const useLoggerUi = create<LoggerUiState>((set, get) => ({
  focusedField: null,
  draft: '',
  pendingUndo: null,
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
  nextField: () => {
    const { focusedField } = get();
    if (!focusedField) return;
    const workout = useActiveWorkout.getState().workout;
    if (!workout) {
      set({ focusedField: null, draft: '' });
      return;
    }
    const flat: { weId: string; setId: string; measure: string }[] = [];
    for (const we of workout.exercises) {
      for (const s of we.sets) flat.push({ weId: we.id, setId: s.id, measure: we.exerciseId });
    }
    const idx = flat.findIndex((f) => f.setId === focusedField.setId);
    if (idx === -1) {
      set({ focusedField: null, draft: '' });
      return;
    }
    const currentWe = workout.exercises.find((e) => e.sets.some((s) => s.id === focusedField.setId));
    if (!currentWe) return;
    const fields = fieldsForCurrent(focusedField.field, currentWe.exerciseId, workout);
    const pos = fields.indexOf(focusedField.field as unknown as never);
    if (pos !== -1 && pos < fields.length - 1) {
      const next = fields[pos + 1]!;
      const nextF = { setId: focusedField.setId, field: next } as FocusedField;
      const allSets = workout.exercises.flatMap((e) => e.sets);
      const t = allSets.find((s) => s.id === nextF!.setId) as unknown as { weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null } | undefined;
      const draft = t ? draftForField(t, nextF) : '';
      set({ focusedField: nextF, draft });
      return;
    }
    const nextSet = flat[idx + 1];
    if (nextSet) {
      const nextWe = workout.exercises.find((e) => e.id === nextSet.weId);
      if (nextWe) {
        const nextFields = fieldsForExercise(nextWe.exerciseId, workout);
        const first = nextFields[0] ?? ('weight' as const);
        const nextF = { setId: nextSet.setId, field: first } as FocusedField;
        const allSets = workout.exercises.flatMap((e) => e.sets);
        const t = allSets.find((s) => s.id === nextF!.setId) as unknown as { weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null } | undefined;
        const draft = t ? draftForField(t, nextF) : '';
        set({ focusedField: nextF, draft });
        return;
      }
    }
    set({ focusedField: null, draft: '' });
  },
  prevField: () => {
    const { focusedField } = get();
    if (!focusedField) return;
    const workout = useActiveWorkout.getState().workout;
    if (!workout) return;
    const flat: { weId: string; setId: string }[] = [];
    for (const we of workout.exercises) flat.push(...we.sets.map((s) => ({ weId: we.id, setId: s.id })));
    const currentWe = workout.exercises.find((e) => e.sets.some((s) => s.id === focusedField.setId));
    if (!currentWe) return;
    const fields = fieldsForCurrent(focusedField.field, currentWe.exerciseId, workout);
    const pos = fields.indexOf(focusedField.field as unknown as never);
    if (pos > 0) {
      const prev = fields[pos - 1]!;
      const prevF = { setId: focusedField.setId, field: prev } as FocusedField;
      const allSets = workout.exercises.flatMap((e) => e.sets);
      const t = allSets.find((s) => s.id === prevF!.setId) as unknown as { weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null } | undefined;
      const draft = t ? draftForField(t, prevF) : '';
      set({ focusedField: prevF, draft });
      return;
    }
    const idx = flat.findIndex((f) => f.setId === focusedField.setId);
    if (idx > 0) {
      const prevSet = flat[idx - 1]!;
      const prevWe = workout.exercises.find((e) => e.id === prevSet.weId);
      if (prevWe) {
        const prevFields = fieldsForExercise(prevWe.exerciseId, workout);
        const last = prevFields[prevFields.length - 1] ?? ('weight' as const);
        const prevF = { setId: prevSet.setId, field: last } as FocusedField;
        const allSets = workout.exercises.flatMap((e) => e.sets);
        const t = allSets.find((s) => s.id === prevF!.setId) as unknown as { weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null } | undefined;
        const draft = t ? draftForField(t, prevF) : '';
        set({ focusedField: prevF, draft });
        return;
      }
    }
  },
}));

function fieldsForExercise(_exerciseId: string, _workout: import('@/db/repo/workouts').WorkoutTree): ('weight' | 'reps' | 'duration' | 'distance')[] {
  return ['weight', 'reps'];
}

function fieldsForCurrent(current: string, _exerciseId: string, _workout: import('@/db/repo/workouts').WorkoutTree): ('weight' | 'reps' | 'duration' | 'distance')[] {
  if (current === 'distance') return ['distance', 'duration'];
  if (current === 'duration') return ['duration'];
  return ['weight', 'reps'];
}

export { formatWeightDraft, formatDistanceDraft, formatDurationDraft, digitsFromDuration, formatDigitsToMSS };
