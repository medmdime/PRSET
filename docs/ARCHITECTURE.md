# PRSET — Architecture

> Read this before any ticket. It replaces `specs/14-architecture.md` (the August 2026 plan with
> Clerk + Supabase + Legend-State). The product specs `00 → 13`, `15` and `16` remain valid except
> where this document says otherwise (see §7 "Deltas vs the specs").

## 1. What PRSET is now

- A **free, open-source (GPL-3.0)** workout logger, competitor of Hevy / Strong. French first.
- **Local-first**: the phone's SQLite database is the only source of truth. Every feature works in
  airplane mode. There is **no application server**.
- **The user owns their data**: an optional Google Sign-In stores an encrypted-at-rest backup in the
  user's own Google Drive (`appDataFolder`), so uninstalling or changing phones never loses anything.
  CSV/JSON export is one tap away.
- **Fully free, no ads, no subscription, no paywall.** Everything the specs call "Pro" is free.
  Funding works like Yuka: the user *chooses* a one-time support level — **5 € (petit) · 10 €
  (moyen) · 20 € (grand)** — through RevenueCat in-app purchases (consumables), plus a Buy Me a
  Coffee link for people outside the stores. Supporting unlocks nothing; it only says thank you.
  *Why IAP and not just an external donation link (decided 2026-09-02):* App Review treats
  "support the developer" links as tips that must go through IAP (guideline 3.1.1; documented
  rejections in 2025), the 3.2.1 (vii) gift exception only covers user-to-user gifts, and the EU
  link-out terms cost 10–15 % plus monthly reporting. IAP under the Small Business Program is 15 %
  and review-safe. The external link in About is kept behind a per-platform flag (T-091).
- **Strava**: publish finished workouts to Strava from the app (spec 16), and optionally import
  Strava cardio activities into the calendar.
- **No identity of ours.** No account, no login. A user who never touches Google, Strava or the
  support screen has the complete app, forever. RevenueCat runs with anonymous ids
  (`docs/STACK.md` §0).

## 2. Stack

The complete, versioned list with usage rules is **`docs/STACK.md`** — read it. Summary:

| Layer | Choice | Where |
|---|---|---|
| App | Expo SDK 57 · React Native 0.86 · TypeScript · expo-router (file routes) | `src/app` |
| Package manager / test runner | **bun** (`bun install`, `bun test`) | `bunfig.toml` |
| Local DB | `expo-sqlite` + **Drizzle ORM** (typed schema, SQL migrations) | `src/db` |
| Settings & small state | `zustand` persisted in **MMKV** | `src/store` |
| UI state | zustand stores per feature (`src/store/*`), live queries via `useLiveQuery` (drizzle) | |
| UI foundation | **rn-primitives** (headless, accessible) + `StyleSheet` fed by `src/theme/tokens.ts`; component source in our repo (React Native Reusables approach, **no Tailwind**) | `src/components/ui` |
| Animation / gestures | Reanimated 4 + Gesture Handler (springs from `src/theme/motion.ts`) | |
| Charts | `victory-native` (Skia) | `src/components/charts` |
| Sheets | `@gorhom/bottom-sheet` | |
| i18n | i18next, FR reference, EN | `src/i18n` |
| Auth | `@react-native-google-signin/google-signin` (scopes: `drive.appdata`) | `src/sync/google` |
| Backup | Google Drive REST v3, `appDataFolder` | `src/sync/drive` |
| Support (5/10/20 €) | `react-native-purchases` (RevenueCat, consumables) | `src/monetisation/support` |
| Strava | OAuth in-app (`expo-web-browser`), token exchange directly from the phone, app secret embedded at build time | `src/integrations/strava` |
| Notifications | `expo-notifications` (local only) | `src/lib/notifications` |
| Health | `expo-health` / Health Connect — V1.1 | |

Native modules ⇒ **development builds** (`bunx expo run:ios`), not Expo Go.

## 3. Folder map

```
src/
  app/                 expo-router routes only (thin: read a store, render components)
    (tabs)/            the 5 tabs: index (Accueil) · routines · workout (Séance) · exercises · profile
    onboarding/        0.1 → 0.11
    logger/            active workout, summary, celebration, share
    routine/           editor, detail, programs
    exercise/          detail (4 tabs), create
    settings/          all sub-pages of spec 09
  components/
    ui/                primitives: Text · Button · Card · Screen · Sheet · Toast · Chip · Segmented …
    logger/            SetRow · NumericKeyboard · RestTimerBanner · PlateCalculator …
    charts/            Line · Bars · Donut · Silhouette · Calendar
  domain/              PURE logic, no RN imports, bun-tested (calc, records, plates, search, streak)
  db/                  schema.ts · client.ts · migrations/ · repositories (queries per aggregate)
  catalog/             bundled exercise catalogue (source/*.json → catalog.json)
  store/               zustand stores (settings, activeWorkout, …)
  sync/                backup file format · Drive client · merge
  import/              Hevy / Strong CSV parsers + mapping
  integrations/strava  OAuth, publish queue, description builder
  monetisation/        support (RevenueCat: 3 one-time levels) — nothing else
  i18n/                fr.json (reference) · en.json
  theme/               tokens.ts (source of truth) · ThemeProvider · motion
  lib/                 mmkv, ids, device, notifications, files, haptics
scripts/               build-catalog.ts, …
tickets/               the work queue for the coding agent
docs/                  this folder
specs/                 the product specs (French) — the "why" and the pixel-level "what"
design/                the design board (HTML) and design-system sources, for reference
```

Rule: **routes are thin, logic lives in `domain/` + `db/` + `store/`.** A screen never computes a
1RM; it calls `epley1RM`. A screen never writes SQL; it calls a repository function.

## 4. Data

- Schema: `src/db/schema.ts` (commented). Every table has `created_at · updated_at · deleted_at ·
  device_id`. Soft delete everywhere. Times = epoch ms. Weights in kg, distances in m, lengths in cm.
- **One active workout** at a time (unique partial index). It is saved on every interaction so it
  survives a kill / reboot (spec 03.2).
- **Personal records are derived**: recomputed from `workout_sets` on save/edit/delete/import
  (`src/domain/records.ts`), never merged.
- The exercise **catalogue is JSON**, not SQL (spec 15). Custom exercises are rows in `exercises`.
  Both share one id namespace; `catalog/index.ts` builds the unified search index.
- Repositories (`src/db/repo/*.ts`) are the only place that writes. Each write stamps
  `updated_at = now, device_id = deviceId()`.

## 5. Sync = backup to the user's Google Drive

Design goals: never lose data; restore on a new phone; best-effort multi-device. No server.

**File layout in `appDataFolder`** (invisible to the user in Drive UI, private to the app):

```
prset/backup.json            full snapshot: { schemaVersion, deviceId, exportedAt, settings, tables: { <table>: rows[] } }
prset/photos/<id>.jpg        workout photos and progress photos (uploaded lazily, wifi-first)
```

**Algorithm** (`src/sync/engine.ts`):

1. `pull`: download `backup.json` if its `modifiedTime` > `lastPulledAt`.
2. `merge`: for every synced table (`SYNCED_TABLES`), for each remote row: insert if unknown,
   else keep the row with the greater `updated_at` (**row-level last-write-wins**); `deleted_at`
   propagates like any other field. Settings merge = field-level LWW is overkill: take the remote
   settings only when the local device never onboarded.
3. `recompute` personal records for exercises touched by the merge.
4. `push`: write the merged snapshot back (multipart upload, `If-Match` on the file's etag; on
   412 conflict → pull again and retry once).
5. Triggers: app foreground (≥ 10 min since last), after saving a workout (debounced 30 s),
   manual "Sauvegarder maintenant". Never blocks the UI; failures are silent + visible in Réglages.

**No data is ever deleted by a merge.** Photos: rows sync immediately, binaries follow. The
backup is a plain JSON so a user can download it from a forked app or a script — that is the point.

## 6. Strava (spec 16) without a server

- The user connects **their own** Strava account from the phone: `expo-web-browser` opens Strava's
  OAuth page (or the Strava app), the user approves, Strava redirects to `prset://localhost/strava`
  (Strava's "Authorization Callback Domain" = `localhost`, which is white-listed). Verify against the
  current Strava docs in ticket T-100.
- The phone then exchanges the code and later refreshes tokens **directly against
  `https://www.strava.com/oauth/token`**. The user's access/refresh tokens live in `expo-secure-store`.
- Strava requires PRSET's *application* `client_secret` on every exchange and refresh and offers no
  PKCE. **Decision (2026-09-02): no relay, no server.** The secret is read at build time by
  `app.config.js` from the `STRAVA_CLIENT_SECRET` environment variable (an EAS secret for release
  builds), exposed to the app as `Constants.expoConfig.extra.stravaClientSecret`, and **never
  committed**. Consequence, stated plainly: the secret is extractable from the installed binary. If it
  is ever abused (Strava quotas are per application, ~1 000 non-upload calls/day), regenerate it in
  Strava's dashboard and ship an update. Forks register their own Strava application.
- Publishing: only the device that created the workout publishes (`device_id` guard), never twice
  (`strava_activity_id`), never a private workout, backoff 1 min · 5 · 30 · 2 h · 12 h, 5 attempts
  then `failed` with a Retry button in Réglages. HTTP 429 doesn't count as an attempt.
- Optional import (activity:read): pull cardio activities into `workouts` with `import_source =
  'strava'`… ⇒ V1.1 ticket, separate scope from publishing.

## 7. Deltas vs the specs (read carefully)

| Spec says | PRSET now |
|---|---|
| Clerk auth, e-mail/password, Apple, Strava login (01) | **No account.** Onboarding has no auth step. "Sauvegarder sur Google Drive" is proposed at the end of onboarding and in Réglages (Google Sign-In only, skippable). Apple Sign-In is not needed because there is no third-party *login* — Google is only used to reach Drive. |
| Social feed, follow, likes, comments, notifications, search users, public profiles (02, 08) | **Out of scope (needs a backend).** Accueil = personal journal: my workouts, streak, PR highlights. Share image + routine file sharing stay. Everything in spec 08 §8.1–8.4, 8.6 is V3. |
| Free vs Pro limits, paywall (10) | **Everything is free.** No limits on routines, custom exercises, chart periods, measurements, photos. Spec 10's paywall screen is replaced by the **Support screen** (3 one-time levels, Yuka-style). |
| "Aucune publicité, jamais" (00 §3.6, 10.5) | **Kept as is.** No ads, no tracking, no analytics SDK. |
| Supabase Storage + CDN for GIFs (15) | **No media server at all** (owner decision 2026-10-05): the exercise pictures are open SVG illustrations (bryllim/workout-guide, CC BY-SA 4.0) bundled in the app — `docs/STACK.md` §2 "Exercise media". An exercise without a fitting drawing has `media: null` → silhouette + name (spec 15.6 "shorter card, not an empty state"). |
| Exercise catalogue delta sync from Postgres (15.7) | Catalogue updates ship **with app updates** (`catalog.json`). V2: fetch a signed `catalog.vN.json` from the CDN. |
| Sync tokens in an RLS-protected table (16.6) | Tokens in `expo-secure-store` on the device. |
| Server-side PR recomputation (14) | `domain/records.ts` on device. |
| Account deletion, e-mail change, password (09) | Replaced by: Sign out of Google, "Supprimer la sauvegarde Drive", "Effacer toutes mes données locales" (double confirmation). |
| Apple Health / Health Connect (07.5, 09) | Kept, V1.1 tickets. |

## 8. Quality bar

- `bun run check` (typecheck + lint + tests) must pass before a ticket is done.
- Pure logic goes in `src/domain` with tests. UI is verified by running the app (`bun run ios`).
- Every user-facing string goes through i18n (`fr.json` is the reference; add the EN key too).
- Every colour/size comes from `src/theme/tokens.ts`; the ESLint rule flags hex literals.
- Accessibility: labels on every control, `maxFontSizeMultiplier={1.3}`, reduced-motion respected
  through `spring()` (spec 11.10).
