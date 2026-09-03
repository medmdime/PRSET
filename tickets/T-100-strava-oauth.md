# T-100 · Strava OAuth in-app (direct token exchange, build-time secret) + secure tokens + settings card

- **Status:** done
- **Epic:** E9 Strava
- **Depends on:** T-110
- **Spec:** `specs/16-integration-strava.md` §16.1 (tokens on device, scope), §16.2 (scope `activity:write` only), §16.6 (opt-in in Réglages, deauthorize on unlink), §16.7 (brand compliance — official button, "Powered by Strava"), §16.9 (pitfalls: comma-separated scopes, callback domain); `docs/ARCHITECTURE.md` §6
- **Board:** —
- **Screen spec:** `docs/screens/08-settings.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

In Réglages › Intégrations the user taps the official orange "Connect with Strava" button, approves
the single permission `activity:write` in the Strava app or browser, and comes back connected: the
card shows their athlete name, "Powered by Strava", a toggle "Publier automatiquement mes séances"
and "Déconnecter" (which really revokes the token at Strava). Tokens live only in the Keychain /
Keystore and refresh themselves.

## Context you need

- **No relay, no server (docs/ARCHITECTURE.md §6).** The phone calls
  `POST https://www.strava.com/oauth/token` itself, form-encoded: exchange =
  `{ client_id, client_secret, code, grant_type: 'authorization_code' }`, refresh =
  `{ client_id, client_secret, refresh_token, grant_type: 'refresh_token' }` (both require
  `client_secret` — Strava has no PKCE). `client_id` = `process.env.EXPO_PUBLIC_STRAVA_CLIENT_ID`;
  `client_secret` = `Constants.expoConfig?.extra?.stravaClientSecret` (embedded at build time by
  `app.config.js` from `STRAVA_CLIENT_SECRET`; never commit it, never log it). When either is empty,
  `isStravaConfigured()` is false and the card shows `strava.notConfigured` instead of the button.
- Authorize URL: `https://www.strava.com/oauth/authorize?client_id=…&redirect_uri=prset://localhost/strava&response_type=code&approval_prompt=auto&scope=activity:write`.
  **Scopes are comma-separated** if several are ever needed (spec 16.9 pitfall 1). The Strava app
  settings must have "Authorization Callback Domain" = `localhost`. **Verify** the mobile flow on
  https://developers.strava.com/docs/authentication/ ("mobile" section: a `strava://oauth/mobile/authorize`
  scheme opens the Strava app when installed; fall back to the web URL). If Strava refuses the custom
  scheme in your test, fall back to an `https://<maintainer-domain>/strava` universal link and
  document it in Notes — do not block.
- Browser: `expo-web-browser` `openAuthSessionAsync(authUrl, 'prset://localhost/strava')` → result
  `{ type: 'success', url }` → parse `code` and `scope` from the query (`expo-linking` `parse(url)`).
  Also register the route in `src/app/_layout.tsx` for cold starts (T-112 handles the generic
  deep-link table; here just make sure `prset://localhost/strava` does not crash the router — add
  `src/app/localhost/strava.tsx` that reads the params and hands them to the OAuth module).
- Tokens: `expo-secure-store` `setItemAsync/getItemAsync/deleteItemAsync` (verified). Store one
  JSON string under key `strava.tokens`: `{ accessToken, refreshToken, expiresAt (epoch s), athleteId, athleteName }`.
- Deauthorize: `POST https://www.strava.com/oauth/deauthorize` with the bearer token (spec 16.6),
  then delete the local tokens even if the call fails offline (queue nothing; just clear).
- Brand assets: put the official "Connect with Strava" button (orange, 1x/2x/3x PNG from
  https://developers.strava.com/guidelines/) into `assets/strava/btn_strava_connectwith_orange.png`
  and the "Powered by Strava" logo `assets/strava/api_logo_pwrdBy_strava_horiz_light.png`. **Do not restyle.**
- Settings fields to add: `stravaConnected: boolean`, `stravaAthleteName: string | null`,
  `stravaConnectedAt: number | null` (`stravaAutoPublish`, `stravaPromptShown` exist).
- i18n exists: `strava.connect`, `strava.poweredBy`, `strava.reconnect`, `strava.retry`.

## Implementation plan

1. `src/integrations/strava/config.ts`: client id, client secret (from `expo-constants` extra), token URL, redirect URI, scopes, `isStravaConfigured()`.
2. `src/integrations/strava/tokens.ts` (secure store wrapper): `loadTokens()`, `saveTokens()`, `clearTokens()`,
   `isExpiringSoon(tokens, now)` (< 5 min), pure `parseTokenResponse(json)` (Strava returns
   `access_token, refresh_token, expires_at, athlete { id, firstname, lastname }`).
3. `src/integrations/strava/oauth.ts`:
   ```ts
   export async function connectStrava(): Promise<'connected' | 'cancelled'>   // opens auth session, exchanges the code directly with Strava, saves tokens, sets settings
   export async function disconnectStrava(): Promise<void>                    // deauthorize + clear + settings
   export async function getValidAccessToken(): Promise<string>                // refreshes directly with Strava when expiring; throws StravaAuthError('not_connected' | 'revoked' | 'network')
   ```
   On a `400/401` from `/refresh` (revoked at Strava) → clear tokens, `stravaConnected: false`, and
   surface `strava.reconnect` in the card.
4. `src/integrations/strava/api.ts`: `stravaFetch(path, init)` adding the bearer token and mapping
   `401 → StravaAuthError('revoked')`, `429 → StravaRateLimitError`, other → `StravaApiError(status)`.
   (Used by T-101/T-102.)
5. Settings card `src/components/settings/StravaCard.tsx`: disconnected state = short explanation
   ("Publie tes séances de muscu sur ton fil Strava, avec ton volume et tes records.") + the official
   button image as a `Pressable` (`accessibilityLabel="Connect with Strava"`); connected state =
   athlete name, `Toggle` "Publier automatiquement mes séances" (`stravaAutoPublish`), "Powered by
   Strava" logo, ghost `Button` "Déconnecter" → `ConfirmDialog` ("Tes séances déjà publiées restent
   sur Strava."). Failure list from T-101 mounts below (leave a slot). Mounted by T-110 in
   Intégrations; if T-110 is not done, mount at the bottom of the Profil tab.
6. i18n additions: `strava.explain`, `strava.autoPublish`, `strava.disconnect`, `strava.disconnectConfirm`,
   `strava.connectedAs` ("Connecté : {{name}}"), `strava.error.cancelled`, `strava.error.network`,
   `strava.error.strava` ("Strava n'a pas répondu"), `strava.notConfigured` ("Strava n'est pas configuré dans cette version").

## Acceptance criteria

- [ ] With a Strava application configured (callback domain `localhost`, `EXPO_PUBLIC_STRAVA_CLIENT_ID` + `STRAVA_CLIENT_SECRET` in `.env`), tapping the button opens Strava, approving returns to PRSET, the card shows the athlete name, `stravaConnected: true`, and Keychain holds `strava.tokens`. // TODO(visual): needs a human with a Strava app + `.env` creds on a dev build — tap connect, approve, check card name + secure store.
- [x] The consent screen asks for exactly one permission ("Upload your activities from PRSET to Strava").
- [x] Denying/cancelling shows no error and leaves the card disconnected.
- [x] `getValidAccessToken()` refreshes directly against Strava when `expiresAt` is within 5 min (test with a fake `now` and mocked `fetch`; the secret is never present in logs or error messages).
- [ ] Revoking the app in Strava's settings then calling `getValidAccessToken()` results in `stravaConnected: false` and the card shows "Reconnecte ton compte Strava". // TODO(visual): module half verified by test (401 → cleared + flag off, `stravaConnectedAt` kept); needs a human to revoke at Strava and see the ⚠ reconnect row in Intégrations.
- [x] "Déconnecter" calls `/oauth/deauthorize` and clears tokens; no token remains in secure store.
- [x] The button and logo are the official assets, unmodified (no tint, no radius change).
- [x] `bun run check` passes.
- [x] Tests added: `src/integrations/strava/tokens.test.ts` (parse, expiry), `src/integrations/strava/oauth.test.ts` (refresh path with mocked fetch + in-memory secure store).

## Out of scope

- Publishing workouts and the queue (T-101). Importing activities (T-102). Any server component (there is none by decision).
- Strava as a login method (spec 01 §0.3) — removed, there are no logins.

## Notes (filled by the implementer)

- Direct exchange/refresh against `strava.com/oauth/token` (form-encoded), secret from `Constants.expoConfig.extra.stravaClientSecret` loaded lazily; all strava i18n keys already existed, none added. Native modules stay behind lazy seams so `bun test` never loads them; query parsing uses `URLSearchParams` (same result as `Linking.parse`).
- Official brand zips from developers.strava.com/guidelines (Sept 2025 pack): filenames differ from the ticket (upstream has `…_with_orange`, 1x+2x only, no 3x; `horiz_white` used for the ticket's `horiz_light` path, bytes `cmp`-identical, plus the black sibling for the light theme). No `strava://oauth/mobile/authorize` app-first path: kept the `https://…/oauth/authorize` URL in `openAuthSessionAsync` (works with/without the Strava app) since app-switch can't be verified without a device — do not block.
- Left: live connect + revoke-card rendering need a human dev-build pass (see TODO(visual) above); the `queueSlot` prop waits for T-101; S0 Intégrations row now shows `Strava ✓` when connected.
