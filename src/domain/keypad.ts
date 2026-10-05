import { roundToStep } from '@/domain/calc';

export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | ',' | 'back';

/**
 * The draft after one key.
 *
 * `replace` is true for a field that was just focused and still shows the
 * value it had: it behaves like selected text, so the first key replaces the
 * value (a digit starts a new number, backspace empties the field) instead of
 * being appended to it — tapping "8" and typing "12" gives 12, not 812.
 */
export function applyKey(draftBefore: string, key: Key, opts: { decimal: boolean; maxDecimals?: number; replace?: boolean }): string {
  const maxDecimals = opts.maxDecimals ?? 2;
  const draft = opts.replace ? '' : draftBefore;
  if (key === 'back') {
    if (!draft) return '';
    return draft.slice(0, -1);
  }
  if (key === ',') {
    // A key the field does not accept changes nothing, not even a selected value.
    if (!opts.decimal) return draftBefore;
    if (draft.includes(',')) return draft;
    if (draft === '' || draft === '0') return '0,';
    return `${draft},`;
  }
  if (draft === '0') {
    return key;
  }
  if (draft === '0,') {
    const afterComma = draft.split(',')[1] ?? '';
    if (afterComma.length >= maxDecimals) return draft;
    return `${draft}${key}`;
  }
  if (draft.includes(',')) {
    const [intPart, decPart = ''] = draft.split(',');
    if (decPart.length >= maxDecimals) return draft;
    return `${intPart},${decPart}${key}`;
  }
  if (draft === '' && key === '0') return '0';
  return `${draft}${key}`;
}

/**
 * The draft of a duration field after one key. Durations are typed as digits
 * that shift in from the right ("1", "3", "0" reads 1:30), four digits at most.
 * `replace`: see `applyKey`.
 */
export function applyDurationKey(draftBefore: string, key: Key, opts: { replace?: boolean } = {}): string {
  if (key === ',') return draftBefore;
  const draft = opts.replace ? '' : draftBefore;
  if (key === 'back') return draft.slice(0, -1) || '0';
  const next = draft === '' || draft === '0' ? key : `${draft}${key}`;
  return next.slice(-4);
}

/**
 * What a cell shows for the draft being typed in it, or null when the draft is
 * empty (the cell then shows its placeholder).
 */
export function draftDisplay(field: string, draft: string): string | null {
  if (draft === '') return null;
  return field === 'duration' ? formatDigitsToMSS(draft) : draft;
}

export function parseDraft(draft: string): number | null {
  if (!draft || draft === ',' || draft === '0,') return null;
  const normalized = draft.replace(',', '.');
  if (normalized.endsWith('.')) return null;
  const n = parseFloat(normalized);
  if (Number.isNaN(n)) return null;
  return n;
}

export function stepValue(current: number | null, step: number, dir: 1 | -1, placeholder: number | null = null): number {
  const base = current ?? placeholder ?? 0;
  const next = base + dir * step;
  const rounded = roundToStep(next, step);
  const clamped = Math.max(0, rounded);
  return Number(clamped.toFixed(10));
}

export function durationFromDigits(digits: string): number {
  if (!digits) return 0;
  const clean = digits.replace(/\D/g, '').replace(/^0+/, '') || '0';
  if (clean === '0') return 0;
  if (clean.length <= 2) return parseInt(clean, 10);
  const sec = parseInt(clean.slice(-2), 10);
  const minStr = clean.slice(0, -2);
  const min = minStr ? parseInt(minStr, 10) : 0;
  const secs = sec >= 60 ? 59 : sec;
  return min * 60 + secs;
}

export function digitsFromDuration(totalS: number): string {
  const s = Math.max(0, Math.floor(totalS));
  if (s === 0) return '0';
  const m = Math.floor(s / 60);
  const sec = s % 60;
  const str = `${m}${String(sec).padStart(2, '0')}`;
  return str.replace(/^0+/, '') || '0';
}

export function formatDigitsToMSS(digits: string): string {
  if (!digits || digits === '0') return '0:00';
  const clean = digits.replace(/\D/g, '').replace(/^0+/, '') || '0';
  if (clean === '0') return '0:00';
  if (clean.length <= 2) return `0:${clean.padStart(2, '0')}`;
  const sec = clean.slice(-2);
  const min = clean.slice(0, -2);
  return `${min}:${sec}`;
}

export function nextFocus(columns: ({ key: string } | string)[], current: string): string | 'validate' {
  const keys = columns.map((c) => (typeof c === 'string' ? c : c.key));
  const idx = keys.indexOf(current);
  if (idx === -1) return 'validate';
  if (idx < keys.length - 1) return keys[idx + 1]!;
  return 'validate';
}

// ── Dragging the keypad away ─────────────────────────────────────────
// The keypad follows the finger downwards and is let go: it leaves or comes
// back. Both rules run on the UI thread during the gesture, hence 'worklet'.

/** Share of the keypad's height the release has to reach, projected, for it to leave. */
export const KEYPAD_DISMISS_FRACTION = 1 / 3;

/** How far ahead of the finger the release looks, in seconds. */
const KEYPAD_PROJECTION_S = 0.2;

/**
 * Offset of the keypad while the finger drags it (`translationY` is positive
 * downwards): point for point on the way down, never above its resting place
 * and never further than its own height.
 */
export function keypadDragOffset(translationY: number, height: number): number {
  'worklet';
  if (translationY <= 0) return 0;
  return translationY > height ? height : translationY;
}

/**
 * Whether the keypad leaves when the finger lets go. The position is projected
 * ahead by the release velocity (points per second, positive downwards), so a
 * short flick down dismisses it and a long drag ended by a flick up keeps it.
 */
export function keypadDismisses(translationY: number, velocityY: number, height: number): boolean {
  'worklet';
  if (height <= 0) return false;
  const projected = translationY + velocityY * KEYPAD_PROJECTION_S;
  return projected > height * KEYPAD_DISMISS_FRACTION;
}
