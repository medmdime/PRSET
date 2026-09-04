// Shared restore state machine (spec 09 §R1, spec 01 §0.7 restore mode).
// Pure and RN-free so `bun test` covers it: phase transitions, backup size /
// date formatting, and the error key per failure step. `RestoreFlow.tsx`
// renders these phases; both callers (onboarding, settings) share them.

import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import type { AppLocale } from '@/lib/locale';

export type RestorePhase =
  | 'idle'
  | 'signingIn'
  | 'searching'
  | 'found'
  | 'notFound'
  | 'restoring'
  | 'done'
  | 'error';

export type RestoreEvent =
  | 'start'
  | 'signedIn'
  | 'cancelled'
  | 'signInFailed'
  | 'backupFound'
  | 'backupMissing'
  | 'searchFailed'
  | 'restore'
  | 'restored'
  | 'restoreFailed'
  | 'retry';

const TRANSITIONS: Record<RestorePhase, Partial<Record<RestoreEvent, RestorePhase>>> = {
  idle: { start: 'signingIn' },
  signingIn: { signedIn: 'searching', cancelled: 'idle', signInFailed: 'error' },
  searching: { backupFound: 'found', backupMissing: 'notFound', searchFailed: 'error' },
  found: { restore: 'restoring' },
  notFound: { start: 'signingIn' },
  restoring: { restored: 'done', restoreFailed: 'error' },
  done: {},
  error: { retry: 'signingIn', start: 'signingIn', restore: 'restoring' },
};

/** Pure transition for the restore flow (spec 09 §R1 steps 1–5). Unknown pairs stay put. */
export function nextRestorePhase(phase: RestorePhase, event: RestoreEvent): RestorePhase {
  return TRANSITIONS[phase][event] ?? phase;
}

function oneDecimal(value: number, locale: AppLocale): string {
  const rounded = (Math.round(value * 10) / 10).toFixed(1);
  return locale === 'fr' ? rounded.replace('.', ',') : rounded;
}

/** Human size for the found card, e.g. "3,2 Mo" / "214 Ko" (spec 01 §0.7). */
export function formatBackupSize(bytes: number, locale: AppLocale): string {
  if (!Number.isFinite(bytes) || bytes < 0) return locale === 'fr' ? '0 Ko' : '0 KB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${oneDecimal(mb, locale)} ${locale === 'fr' ? 'Mo' : 'MB'}`;
  return `${oneDecimal(bytes / 1024, locale)} ${locale === 'fr' ? 'Ko' : 'KB'}`;
}

/** Short date for the found card, e.g. "12 août 2026" (spec 01 §0.7). */
export function formatBackupDate(ms: number, locale: AppLocale): string {
  return format(new Date(ms), 'd MMM yyyy', { locale: locale === 'fr' ? fr : enUS });
}

/** Which toast the error state shows: sign-in failures vs restore failures. */
export function restoreErrorKey(failedStep: 'signin' | 'search' | 'restore'): string {
  return failedStep === 'signin' ? 'errors.googleSignIn' : 'onboarding.restore.error';
}
