# T-112 · Deep links, app icon, splash, wordmark

- **Status:** done
- **Epic:** E10 Settings/Polish
- **Depends on:** T-004
- **Spec:** `specs/00-vision-navigation.md` §5 (deep links `prset://workout/{id}`, `prset://user/{pseudo}` — removed, `prset://routine/{id}`), `specs/11-design-system.md` §11.1 (logo: wordmark "PRSET" en chasse serrée + monogramme "P" traversé d'une barre), `specs/04-routines-programmes.md` §4.5 (routine link), `specs/16-integration-strava.md` §16.9 (`prset://localhost/strava` callback)
- **Board:** the title block "PRSET · Planche d'écrans · V1" shows the wordmark treatment (tight tracking, Cabinet Grotesk)
- **Estimate:** S

## Goal

Every `prset://` link the app produces or receives lands on the right screen, including on a cold
start, and the app finally looks like PRSET on the home screen: a black icon with a white "P"
crossed by a bar, a black splash with the monogram, and a wordmark component used in the Accueil
header and the share image.

## Context you need

- `app.json` (or `app.config.ts` after T-080) has `scheme: "prset"`. expo-router maps URL paths to
  files under `src/app`, so a link `prset://workout/abc` opens `src/app/workout/[id].tsx` — but the
  logical screens live elsewhere (`src/app/logger/summary`, `src/app/exercise/[id]`, …). Use a
  **redirect table** instead of moving screens.
- `expo-linking`: `useURL()`, `addEventListener('url', …)`, `parse(url)`, `createURL(path)`. Verified
  in `node_modules/expo-linking/build/Linking.d.ts`.
- Routes that must exist as targets (created by other tickets): workout detail (T-051)
  `/(tabs)/index` → `/workout/[id]` route file location is decided by T-051 — read it; routine detail
  (T-032); routine import screen (T-034) at `/routine/import?file=…`; Strava callback (T-100)
  `/localhost/strava`.
- Icons: current files are the Expo template placeholders (`assets/images/icon.png`,
  `assets/images/android-icon-*.png`, `assets/images/splash-icon.png`, `assets/expo.icon/` for the
  iOS 26 layered icon). Tools: check `which rsvg-convert magick convert` and `bunx sharp-cli --help`;
  if none is available, generate with a tiny bun script using `@resvg/resvg-js` (`bun add -d @resvg/resvg-js`).
  The logo uses **no colour**: white on black (dark register), black on white for the light splash variant.

## Implementation plan

1. `src/lib/links.ts` (pure, tested):
   ```ts
   export type AppLink = { kind: 'workout'; id: string } | { kind: 'routine'; id: string } | { kind: 'routine-import'; file: string } | { kind: 'strava-callback'; code?: string; scope?: string; error?: string } | { kind: 'unknown'; url: string };
   export function parseAppLink(url: string): AppLink              // handles prset://…, https://prset.app/… (future universal links) and file:// *.prset-routine.json
   export function buildLink(link: AppLink): string                 // createURL
   export function routeFor(link: AppLink): Href | null             // the expo-router href for each kind
   ```
2. `src/lib/use-deep-links.ts`: on mount read `Linking.getInitialURL()` (cold start) and subscribe to
   `url` events; when the DB gate is ready and onboarding is done, `router.push(routeFor(link))`;
   during onboarding, stash the link in a module variable and replay after `done`. Mount in
   `src/app/_layout.tsx`. Strava callbacks are handed to T-100's `oauth.ts` `handleCallback(link)`
   when the auth session did not capture them (cold start case).
3. Catch-all routes (thin redirects only): `src/app/workout/[id].tsx`, `src/app/routine/[id].tsx`,
   `src/app/routine/import.tsx` (if T-034 has not created it, create the file with a placeholder that
   reads `file` and shows "Bientôt"), `src/app/localhost/strava.tsx` (T-100 may have created it).
   Unknown links → toast `links.unknown` and go to the Séance tab.
4. Wordmark: `src/components/brand/Wordmark.tsx` (`Text variant="display"`-based, size prop, tracking
   `-0.06em` equivalent → `letterSpacing: -0.06 * size`, uppercase, `fontFamily: fonts.display`) and
   `Monogram.tsx` (react-native-svg: a bold "P" whose bowl is crossed by a horizontal bar with two
   small plate rectangles at the ends — 3 shapes, `fill={color}`). Use `Wordmark` in the Accueil
   header (T-050), the share image (T-023), the onboarding intro and About.
5. Assets: `scripts/build-icons.ts` renders `assets/brand/monogram.svg` (write the SVG by hand: 1024 ×
   1024, black background, white monogram centred at 62 % width) to `assets/images/icon.png` (1024),
   `android-icon-foreground.png` (1024 with 20 % safe padding), `android-icon-monochrome.png` (white on
   transparent), `splash-icon.png` (400 × 400 transparent, white monogram). Delete `assets/expo.icon/` and
   point `ios.icon` at `./assets/images/icon.png` unless the layered icon is regenerated. Set
   `android.adaptiveIcon.backgroundColor` and splash `backgroundColor` to `#000000` (already).
6. i18n: `links.unknown` ("Ce lien ne mène nulle part."), `links.openingRoutine`.

## Acceptance criteria

- [x] `bun test src/lib/links.test.ts` passes: parse/build round trip for the 4 kinds, https and file variants, unknown fallback.
- [ ] `xcrun simctl openurl booted "prset://workout/<existing id>"` (iOS) / `adb shell am start -a android.intent.action.VIEW -d "prset://routine/<id>"` open the right screen both when the app is running and from a cold start.
- [x] A link received during onboarding opens after onboarding completes.
- [ ] Home screen icon shows the monogram on black on both platforms; the splash is black with the white monogram and no visible jump into the app's black canvas.
- [ ] `Wordmark` renders in Cabinet Grotesk when fonts are loaded (T-001) and degrades to the system font otherwise.
- [x] `bun run check` passes.
- [x] Tests added: `src/lib/links.test.ts`.

## Out of scope

- Universal links / `.well-known` files (needs the maintainer domain; note it in Notes for T-115). Share image content (T-023). Routine import logic (T-034).

## Notes (filled by the implementer)

- Redirect table in `src/lib/links.ts` (no native imports, 18 tests); `useDeepLinks()` in `_layout.tsx` stashes links until DB+onboarding gates pass, then replays; cold-start Strava codes finish via `completeStravaConnect`. No redirect files needed for workout/routine/strava — T-051/T-032/T-100 already own those paths; only `routine/import.tsx` was created (placeholder for T-034).
- `buildLink` builds `prset://…` strings directly instead of calling `expo-linking createURL` so `links.ts` stays importable by `bun test`; the form is identical while the scheme is `prset`.
- `Screen.title` now accepts a node for the branded Accueil header; `Wordmark` also used in share image, onboarding intro, About. Icons rendered with `bunx sharp-cli` (no new dep); PNG pixels verified by script (black bg / transparent + white monogram). Universal-links `.well-known` left for T-115 as scoped.
- // TODO(visual): confirm the home-screen icon + black splash on a real device (no jump into the black canvas), and that Wordmark renders Cabinet Grotesk (system fallback otherwise).
