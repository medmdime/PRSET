// Google Sign-In (ARCHITECTURE §5, ticket T-080): one tap, native sheet,
// single scope `drive.appdata`. Nothing else is read from Google — no
// contacts, no profile beyond the e-mail shown on the card.
//
// Requires a development build (`bun run ios` / `bun run android`), not Expo
// Go. Without env ids (`isGoogleConfigured() === false`) every function is a
// safe no-op / null / throw `not_signed_in`: the app still boots and the card
// shows "Non configuré".
//
// The native module cannot be statically imported (bun tests cannot parse it),
// so it is loaded lazily and every failure is mapped through the pure
// `mapGoogleError` (`./google-errors`, tested). Android needs the SHA-1
// registered in Google Cloud — no code, see ticket Notes.

import { useSettings } from '@/store/settings';

import {
  GOOGLE_CANCELLED,
  GOOGLE_IN_PROGRESS,
  GOOGLE_PLAY_SERVICES,
  GOOGLE_SIGN_IN_REQUIRED,
  GoogleAuthError,
  mapGoogleError,
} from './google-errors';

export { GoogleAuthError };
export type { GoogleAuthCode } from './google-errors';

/** The only Google scope PRSET ever requests (the app-data folder). */
export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

type GoogleSigninModule = typeof import('@react-native-google-signin/google-signin');

let nativePromise: Promise<GoogleSigninModule | null> | null = null;
let configured = false;

export const isGoogleConfigured = () => Boolean(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);

/** Lazy native import: the package is native-only (kept out of the static graph so `bun test` works). */
async function loadNative(): Promise<GoogleSigninModule | null> {
  try {
    return await import('@react-native-google-signin/google-signin');
  } catch {
    return null;
  }
}

/** Configured module, or `null` when ids are missing / native is unavailable. */
async function ensureConfigured(): Promise<GoogleSigninModule | null> {
  if (!isGoogleConfigured()) return null;
  if (!nativePromise) {
    nativePromise = (async () => {
      const mod = await loadNative();
      if (!mod) return null;
      if (!configured) {
        mod.GoogleSignin.configure({
          webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '',
          iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined,
          scopes: [DRIVE_APPDATA_SCOPE],
          offlineAccess: false,
        });
        configured = true;
      }
      return mod;
    })();
  }
  return nativePromise;
}

function persistEmail(email: string): void {
  useSettings.getState().set({ googleAccountEmail: email, googleConnectedAt: Date.now() });
}

/**
 * Translates the live (platform-numeric) `statusCodes` values to the canonical
 * names `mapGoogleError` understands (`12501`/`-2` → `SIGN_IN_CANCELLED`,
 * `ASYNC_OP_IN_PROGRESS` → `IN_PROGRESS`, …).
 */
function canonicalise(error: unknown, codes: { [k: string]: string }): unknown {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const raw = (error as { code?: unknown }).code;
    if (typeof raw === 'string') {
      if (raw === codes.SIGN_IN_CANCELLED) return { code: GOOGLE_CANCELLED };
      if (raw === codes.PLAY_SERVICES_NOT_AVAILABLE) return { code: GOOGLE_PLAY_SERVICES };
      if (raw === codes.IN_PROGRESS) return { code: GOOGLE_IN_PROGRESS };
      if (raw === codes.SIGN_IN_REQUIRED) return { code: GOOGLE_SIGN_IN_REQUIRED };
    }
  }
  return error;
}

/** Idempotent; called once from `src/app/_layout.tsx`. No-op without env ids. */
export function configureGoogle(): void {
  if (!isGoogleConfigured()) return;
  void ensureConfigured();
}

/**
 * Native account sheet. Resolves `null` when the user cancels (no toast, the
 * card stays in state A). On success writes `googleAccountEmail` /
 * `googleConnectedAt` to settings.
 */
export async function signIn(): Promise<{ email: string } | null> {
  const mod = await ensureConfigured();
  if (!mod) throw new GoogleAuthError('not_signed_in');
  let email: string;
  try {
    const res = await mod.GoogleSignin.signIn();
    if (res.type !== 'success') return null;
    email = res.data.user.email;
  } catch (e) {
    const code = mapGoogleError(canonicalise(e, mod.statusCodes as unknown as { [k: string]: string }));
    if (code === 'cancelled') return null;
    throw new GoogleAuthError(code);
  }
  persistEmail(email);
  return { email };
}

/** Silent re-auth (no UI). `null` when no credential was saved. */
export async function signInSilently(): Promise<{ email: string } | null> {
  const mod = await ensureConfigured();
  if (!mod) return null;
  try {
    const res = await mod.GoogleSignin.signInSilently();
    if (res.type !== 'success') return null;
    persistEmail(res.data.user.email);
    return { email: res.data.user.email };
  } catch (e) {
    const code = mapGoogleError(canonicalise(e, mod.statusCodes as unknown as { [k: string]: string }));
    if (code === 'not_signed_in' || code === 'cancelled') return null;
    throw new GoogleAuthError(code);
  }
}

/**
 * `signOut` + `revokeAccess`, then clears the settings fields. Best-effort on
 * the native calls (an offline revoke still clears locally) — always resolves.
 */
export async function signOut(): Promise<void> {
  const mod = await ensureConfigured();
  try {
    await mod?.GoogleSignin.signOut();
  } catch {
    // Local state is cleared below regardless.
  }
  try {
    await mod?.GoogleSignin.revokeAccess();
  } catch {
    // Offline: the Drive file stays, the local link is still cleared.
  }
  useSettings.getState().set({ googleAccountEmail: null, googleConnectedAt: null });
}

/**
 * Sync source of truth for the UI: the persisted e-mail (warmed by
 * `signInSilently()` at startup), so components never touch the native module.
 */
export function currentUser(): { email: string } | null {
  const email = useSettings.getState().googleAccountEmail;
  return email ? { email } : null;
}

/**
 * Fresh access token for the Drive client (T-082): silent sign-in first (free
 * when already signed in, restores the session after a restart), then
 * `getTokens().accessToken`. Throws `GoogleAuthError('not_signed_in' |
 * 'play_services' | 'network' | 'unknown')`.
 */
export async function getAccessToken(): Promise<string> {
  const mod = await ensureConfigured();
  if (!mod) throw new GoogleAuthError('not_signed_in');
  const codes = mod.statusCodes as unknown as { [k: string]: string };
  try {
    const silent = await mod.GoogleSignin.signInSilently();
    if (silent.type === 'success') persistEmail(silent.data.user.email);
  } catch (e) {
    throw new GoogleAuthError(mapGoogleError(canonicalise(e, codes)));
  }
  try {
    const tokens = await mod.GoogleSignin.getTokens();
    if (typeof tokens.accessToken !== 'string' || tokens.accessToken.length === 0) {
      throw new GoogleAuthError('not_signed_in');
    }
    return tokens.accessToken;
  } catch (e) {
    if (e instanceof GoogleAuthError) throw e;
    throw new GoogleAuthError(mapGoogleError(canonicalise(e, codes)));
  }
}
