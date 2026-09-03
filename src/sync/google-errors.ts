// Google Sign-In error mapping (ARCHITECTURE §5, ticket T-080).
//
// Pure module: no native imports, so `bun test` can import it. The native
// `statusCodes` values are platform numerics (`12501` on Android, `-2` on iOS,
// `ASYNC_OP_IN_PROGRESS` for in-progress), so `src/sync/google.ts`
// canonicalises the live values to the names below before calling
// `mapGoogleError` — the literals here are only the fallback.

export type GoogleAuthCode = 'cancelled' | 'not_signed_in' | 'play_services' | 'network' | 'unknown';

export class GoogleAuthError extends Error {
  readonly code: GoogleAuthCode;
  constructor(code: GoogleAuthCode) {
    // The message carries only the code: tokens and e-mails never appear in errors.
    super(code);
    this.name = 'GoogleAuthError';
    this.code = code;
  }
}

/** Canonical native code names (`google.ts` maps the live `statusCodes` to these). */
export const GOOGLE_CANCELLED = 'SIGN_IN_CANCELLED';
export const GOOGLE_IN_PROGRESS = 'IN_PROGRESS';
export const GOOGLE_PLAY_SERVICES = 'PLAY_SERVICES_NOT_AVAILABLE';
export const GOOGLE_SIGN_IN_REQUIRED = 'SIGN_IN_REQUIRED';

/** Extracts a string `code` from whatever the native module rejected with. */
export function errorCodeOf(error: unknown): string | undefined {
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  return '';
}

/**
 * Maps a native Google Sign-In failure to a `GoogleAuthCode` (spec: cancelled
 * sheet, missing Play Services, in-progress op, everything else).
 * `IN_PROGRESS` (a previous op never settled) maps to `unknown`: it is a
 * transient library state, not an auth state the UI can act on.
 */
export function mapGoogleError(error: unknown): GoogleAuthCode {
  const code = errorCodeOf(error);
  if (code === GOOGLE_CANCELLED) return 'cancelled';
  if (code === GOOGLE_PLAY_SERVICES) return 'play_services';
  if (code === GOOGLE_SIGN_IN_REQUIRED) return 'not_signed_in';
  if (code === GOOGLE_IN_PROGRESS) return 'unknown';
  if (typeof code === 'string' && /network/i.test(code)) return 'network';
  if (/network|fetch|failed to fetch|not connected/i.test(messageOf(error))) return 'network';
  return 'unknown';
}
