# T-080 · Google Sign-In with `drive.appdata` scope, account card in Réglages

- **Status:** done
- **Epic:** E7 Sync
- **Depends on:** T-002
- **Spec:** `docs/ARCHITECTURE.md` §5 (Sync) and §7 (no accounts — Google is only the key to the user's Drive), `specs/09-reglages.md` › Compte (adapted)
- **Board:** —
- **Screen spec:** `docs/screens/08-settings.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

The user can connect their Google account (one tap, native Google sheet) with the single scope
`https://www.googleapis.com/auth/drive.appdata`, see which account is connected in Réglages, and
disconnect. The rest of the app obtains a fresh access token through one function. Nothing else is
read from Google — no contacts, no profile beyond the e-mail shown on the card.

## Context you need

- Library: `@react-native-google-signin/google-signin` v16 (installed). Verified API in
  `node_modules/@react-native-google-signin/google-signin/lib/typescript/src/signIn/GoogleSignin.d.ts`:
  `GoogleSignin.configure(options)`, `signIn()` → `SignInResponse` (`type: 'success' | 'cancelled'`),
  `signInSilently()`, `signOut()`, `revokeAccess()`, `getCurrentUser()`, `getTokens()` → `{ idToken, accessToken }`,
  `hasPlayServices()`; `statusCodes` for errors. Configure options: `webClientId`, `iosClientId`,
  `scopes: string[]`, `offlineAccess` (keep `false` — we never need a server refresh token).
- Config plugin is already in `app.json` with `iosUrlScheme: "com.googleusercontent.apps.REPLACE_ME"`;
  env vars `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, `GOOGLE_IOS_URL_SCHEME`
  are in `.env.example`. The plugin needs the real scheme at prebuild: read it from
  `process.env.GOOGLE_IOS_URL_SCHEME` by converting `app.json` → `app.config.ts` (keep every current
  value; only the plugin entry becomes dynamic). Android needs the SHA-1 registered in Google Cloud —
  document in Notes, no code.
- Requires a development build (`bun run ios` / `bun run android`), not Expo Go.
- Settings fields to add in `src/store/settings.ts`: `googleAccountEmail: string | null`,
  `googleConnectedAt: number | null`.
- Nothing here touches Drive files (T-082) or the backup format (T-081).

## Implementation plan

1. `app.config.ts`: export the existing `app.json` content as `ExpoConfig`, replacing the google-signin
   plugin's `iosUrlScheme` with `process.env.GOOGLE_IOS_URL_SCHEME ?? 'com.googleusercontent.apps.REPLACE_ME'`.
   Delete `app.json`. Verify `bunx expo config --type public` prints the config.
2. `src/sync/google.ts`:
   ```ts
   export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
   export function configureGoogle(): void            // idempotent; called once from src/app/_layout.tsx
   export async function signIn(): Promise<{ email: string } | null>   // null when cancelled
   export async function signInSilently(): Promise<{ email: string } | null>
   export async function signOut(): Promise<void>     // signOut + revokeAccess; clears settings fields
   export function currentUser(): { email: string } | null
   export async function getAccessToken(): Promise<string>   // signInSilently first if needed, then getTokens().accessToken; throws GoogleAuthError('not_signed_in' | 'play_services' | 'network' | 'unknown')
   export const isGoogleConfigured = () => Boolean(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID)
   ```
   Map `statusCodes.SIGN_IN_CANCELLED`, `PLAY_SERVICES_NOT_AVAILABLE`, `IN_PROGRESS` to `GoogleAuthError`
   codes. On success write `googleAccountEmail`, `googleConnectedAt` to settings.
3. Hook `src/sync/use-google-account.ts`: `{ email, connected, connecting, connect(), disconnect() }`
   wrapping the above with a `Toast` on errors (i18n `google.error.*`).
4. Component `src/components/settings/GoogleAccountCard.tsx`: `Card` with title "Sauvegarde Google
   Drive", state A (not connected): 2-line explanation + `Button` "Connecter Google" (disabled with
   caption "Non configuré" when `!isGoogleConfigured()`); state B (connected): the e-mail, "Dernière
   sauvegarde : —" placeholder line (T-082 fills it), ghost `Button` "Déconnecter". T-110 mounts the
   card at the top of Réglages; T-070 uses `connect()` on the backup step. Until T-110, mount the card
   temporarily at the bottom of the Profil tab.
5. Startup: in `src/app/_layout.tsx` call `configureGoogle()` once (guard on `isGoogleConfigured()`),
   and `signInSilently()` in the background so `currentUser()` is warm.
6. i18n: `google.connect`, `google.disconnect`, `google.notConfigured`, `google.explain` ("Ta sauvegarde
   est stockée dans un dossier privé de TON Google Drive. PRSET ne lit rien d'autre."), `google.error.cancelled`,
   `google.error.playServices`, `google.error.network`, `google.error.unknown`, `settings.lastBackup`.

## Acceptance criteria

- [ ] With valid client ids in `.env`, tapping "Connecter Google" shows the native Google account sheet requesting only the Drive app-data permission; after success the card shows the e-mail and `googleAccountEmail` is persisted.
- [ ] Cancelling the sheet shows no error toast and leaves the card in state A.
- [ ] `getAccessToken()` returns a non-empty token after sign-in, and after an app restart (silent sign-in), without any user interaction.
- [ ] "Déconnecter" revokes access and clears `googleAccountEmail`; the card returns to state A.
- [x] Without env ids the app still boots; the button is disabled with "Non configuré".
- [x] `app.config.ts` replaces `app.json` and `bunx expo config --type public` succeeds.
- [x] `bun run check` passes.
- [x] Tests added: `src/sync/google-errors.test.ts` for the status-code → `GoogleAuthError` mapping (pure function `mapGoogleError`).

## Out of scope

- Drive file operations, sync triggers, restore (T-082). Backup format (T-081). Photo sync (T-083).

## Notes (filled by the implementer)

- `app.config.ts` replaces both `app.json` and `app.config.js` (the Strava-secret extender was merged in; it could not survive `app.json` deletion). Shell blacks stay literal with a pointer comment — the Expo CLI cannot resolve a tokens import (verified: exit 1) — so the hex-rule carve-out in `eslint.config.js` now covers `app.config.ts`.
- `src/sync/google.ts` lazy-loads the native module (it cannot be statically imported under bun) and canonicalises the live, platform-numeric `statusCodes` to names before the pure, tested `mapGoogleError`; `signOut` is best-effort native then always clears settings; `currentUser()` reads warmed settings. Android SHA-1 must be registered in Google Cloud (no code).
- // TODO(visual): criteria 1–4 need a dev build with real client ids — check the native sheet requests only the Drive app-data permission, cancelling shows no toast, `getAccessToken()` survives a restart, and "Déconnecter" revokes and clears.
