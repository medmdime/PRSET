import { roundToStep } from '@/domain/calc';

export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | ',' | 'back';

export function applyKey(draft: string, key: Key, opts: { decimal: boolean; maxDecimals?: number }): string {
  const maxDecimals = opts.maxDecimals ?? 2;
  if (key === 'back') {
    if (!draft) return '';
    return draft.slice(0, -1);
  }
  if (key === ',') {
    if (!opts.decimal) return draft;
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
