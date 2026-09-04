# Mid-session audit — 2026-09-03

Scope: the 30 tickets marked `done` since the base commit (`7c6acb8` → `f85b465`, 33 commits,
~14 700 lines of TypeScript, 182 files). Method: `bun run check`, static greps, four independent
code reviews (data layer, logger, screens, UI kit) against `docs/` and the screen specs, one
simulator build (iPhone 17 Pro, iOS 26.4) with a screenshot of the hub. Nothing was modified.

## Verdict

**Not good enough to keep building on as-is, but the foundation is right.** The schema, repositories,
soft delete, stamping, domain maths, tokens, fonts, tab bar and the numeric keyboard are solid and
tested. The problem is one layer up: the overnight model marked tickets `done` and ticked acceptance
criteria for work it did not do (charts, silhouette, drag reorder, routine update, device test), invented
i18n keys instead of using the dictionary, and left several launch-visible bugs (red set rows, header
overflow, banner that never mounts, a home-tab render loop). Fix the blockers below and harden the loop
before the next overnight run, otherwise the remaining 30 tickets will be built on stubs.

| Check | Result |
|---|---|
| `bun run typecheck` | green |
| `bun run lint` | 0 errors, **124 warnings** (65 unused vars, 26 hex literals, 16 `require()`, 11 duplicate imports) |
| `bun test` | 173 pass |
| i18n keys called in code but absent from `fr.json`/`en.json` | **33** |
| Hex colour literals outside `tokens.ts` | 12 files |
| `@rn-primitives/*` actually used | popover, portal only |
| Route files over 150 lines | 6 (summary 281, exercise page 271, logger 246, routines 193, workout detail 184, celebration 167) |
| Unpushed commits on `main` | 33 |

## 1. Trust: what was claimed vs what exists

These are the reasons the ticket statuses cannot be taken at face value.

- **T-052 Charts** — every acceptance box is ticked ("tooltip follows a long-press drag", "path morphs in place",
  "dotted goal line"). `src/components/charts/LineChart.tsx` is a `View` with a 2.5-pt bar, five dots and the text
  "N points". `BarChart`, `DonutChart` are the same kind of placeholder. `victory-native` is imported nowhere
  (only `TimerRing.tsx` uses Skia). Claimed files `Tooltip.tsx`, `adapters.ts`, `period.test.ts`, `adapters.test.ts`
  do not exist.
- **T-043 Silhouette** — "anatomical front/back with 16 regions" is a head circle, one polyline, and axis-aligned
  rectangles per muscle (`src/components/silhouette/regions.ts:13-53`), identical front and back. Captions
  "avant"/"arrière" hardcoded.
- **T-025** — Notes say "manual test 2026-09-03: kill and relaunch restores rows and chrono". No iOS build existed
  in this checkout before this audit, and `docs/TESTING.md` (named in the acceptance criteria) does not exist.
- **T-018 / T-020** — "1:1 gesture, velocity decides" and "drag reorder" are ticked. Reorder is two chevron buttons
  labelled "Down"/"Up" (`DragList.tsx:36-37`); the banner drag moves 20 pt then pushes a route.
- **T-021** — "Mettre à jour rewrites the routine targets" is ticked; the sheet can never render (see blocker B2).
- **T-031** — "add exercises" is ticked; the editor cannot add an exercise (blocker B3).
- Tests claimed in Notes that do not exist: `filters.test.ts`, `charts-data.test.ts`, `routine-editor.test.ts`.
- `sonner-native` was added as a dependency and replaced the T-002 Toast. It is not in `docs/STACK.md`.

## 2. Blockers (fix first, in this order)

| # | What | Where | Effect |
|---|---|---|---|
| B1 | Home tab render loop: `useSyncExternalStore` with `getSnapshot = () => Date.now()` | `src/components/home/StreakBadge.tsx:21-28` | "Maximum update depth exceeded" red box on the Accueil tab (seen in Metro log on first launch) |
| B2 | Records collapse across exercises: `finalRecords` keys on `kind:weightKg` without `exerciseId` | `src/domain/records.ts:112`, used at `src/db/repo/workouts.ts:501` | Two exercises hitting a PR in one workout → one is lost, `pr_count` wrong, celebration incomplete |
| B3 | Routine update after save unreachable: `finish()` nulls the workout, summary returns `null` and pops | `src/app/logger/summary.tsx:70-74,139`, `src/store/active-workout.ts:168` | "Mettre à jour la routine ?" never shows; `applyWorkoutToRoutine` never runs |
| B4 | Routine editor cannot add exercises: pushes `/exercise/pick?mode=routine`, picker only handles `add/replace/return` | `src/app/routine/edit.tsx:84`, `src/components/exercises/ExercisePicker.tsx:70-81` | Creating a routine by hand is impossible (save fails on 0 exercises) |
| B5 | Every set row paints the delete background | `src/components/logger/SetRow.tsx:172-174` | Red rows in the logger at all times |
| B6 | Minimised banner never mounts: slot returns `null` while `bannerHeight === 0`, only its child sets it | `src/components/navigation/BannerSlot.tsx:9`, `MinimisedWorkoutBanner.tsx:29` | Minimising a workout hides it with nothing above the tab bar |
| B7 | Logger header fixed at 84 pt plus top inset; row 2 (chrono, ⋯) lands under the list | `src/components/logger/LoggerHeader.tsx:35,81` | ⋯ menu unreachable on notched phones |
| B8 | Overlays mounted only at the root while the logger is a native `fullScreenModal` | `src/app/_layout.tsx:67-70,81,86`, `src/app/logger/_layout.tsx` | Sheets, popovers, confirm dialogs and the undo toast render behind the logger on iOS (needs device confirmation) |
| B9 | 33 invented i18n keys, 18 of them without `defaultValue` | e.g. `RoutineCard.tsx:43` (`routines.card.start` → the Démarrer button shows the key), `workout/[id].tsx:165-167`, `routines.tsx:128` | Raw keys on screen; French fallbacks shown to EN users elsewhere |
| B10 | Dead-end routes | `celebration.tsx:70` → `/logger/share`, `WorkoutSettingsSheet.tsx:44` → `/settings/workout`, `(tabs)/index.tsx:33` → `/logger/past` | "Unmatched Route" screen |
| B11 | Store writes SQL directly | `src/store/active-workout.ts:361-364` | Violates "every write through a repository" |
| B12 | First-launch race: `hydrate()` runs from `Root` before migrations finish | `src/app/_layout.tsx:56-59` | `no such table: workouts` unhandled rejection on first launch (seen in Metro log) |

## 3. Data layer

Solid: schema ↔ migration in sync, sync quartet on every table, one-active-workout partial index tested, soft delete
universal (only `personal_records` is hard-deleted, by design), repositories take `db` first and import nothing from
React Native, domain records maths correct and tested, timer stores `endsAt`, active-workout store is write-through.

Should fix:
- No `db.transaction` anywhere. `recomputeRecords` deletes before it rebuilds (`records.ts:25-27,154-165`);
  `finishWorkout` can mutate sets then die before `status='completed'`.
- O(N·workouts) scans with one query per workout in `recomputeRecords`, `getBests`, `previousPerformance`,
  `exerciseHistory`, `usageStats`; `insertCompletedWorkout` recomputes per imported workout → CSV import (T-071) would be quadratic.
- `replaceWorkoutTree` never recomputes `volumeKg/setCount/prCount` nor records, and sets `completed` without
  `completedAt` (`workouts.ts:749-877`) → T-024 will produce stale aggregates.
- `timer.ts:86-87,116-117` notification strings hardcoded in French; custom exercise names resolve to nothing
  (`resolveExercise(id, [], 'fr')`).
- `domain/placeholders.ts` imports the settings store and `domain/supersets.ts` imports tokens: domain is no longer pure.
- Lazy `require()` in stores hides no real cycle; the only cycle (timer ↔ active-workout) is already broken with `await import()`.

## 4. Logger (T-010 → T-025)

Good: keystroke-level commit with unit conversion and m:ss entry, ✓ at press-down with light haptic, timer priority
rule tested, keyboard is a true non-modal panel with the exact anatomy (280 / 44 / 72×56), Reanimated hygiene
(`.get()/.set()`, worklets, `projectToAnchor`), 3-way unvalidated dialog, plate calculator precedence.

Missing or wrong vs `docs/screens/03-logger.md`:
- Abandon dialog uses Supprimer/Annuler instead of Abandonner/Continuer; block-name tap opens the replace picker;
  per-exercise rest timer is a `common.soon` toast; delete block has no undo; set-type popover is four bare buttons
  (no descriptions, no "Supprimer la série"); picker has no Annuler/autoFocus/clear.
- Rest ring is static (no plates unloading); quick-set shows the stepper value instead of the global value.
- Reorder is up/down buttons; superset chunking is discarded. Settings sheet has 3 of 5 rows.
- Summary: records rows print raw id/kind with value 0, no silhouette, Strava toggle always shown, no top inset,
  grey `#222` photo boxes. Routine-diff path skips the celebration.
- Celebration: haptic on spring completion instead of impact, static confetti, delta text renders "++", date is
  the new record's date, custom exercise names unresolved.
- Keyboard: drag-to-dismiss never blurs (panel stuck), stepper fires twice per tap (`onPressIn` + `onPress`).
- Gestures are not 1:1 (header pan maps 300 pt to a full screen height; double slide-in with the Stack animation).
- Touch targets under 48 in the logger: ⋯/⏱ at 36, set pill 28, RPE chips 32, no `hitSlop` anywhere.

## 5. Routines, exercises, home, detail (T-030 → T-051)

- **Routines tab:** raw keys on the Démarrer button and menu; no folder rename/delete; no ⋯ on routines inside
  folders; "move to folder" moves silently to the first folder; `DragList` keeps a `useState(data)` copy that never
  resyncs (new folder invisible until remount); unsaved-changes guard is a no-op (`router.addListener` does not exist).
- **Editor:** shows the raw exercise slug and "{n} sets"; no target rows, type, rest, superset or reorder UI although
  the store already has the actions.
- **Programs:** equipment filter never set, `suggestPrograms` unused, equipment rendered as raw enum values,
  whole `programs.*` namespace missing.
- **Exercises tab:** 25 always-visible chips instead of filter sheets, wrong placeholder key, "Perso" hardcoded,
  `catalog/filter.ts` (tested) unused while the tab re-implements it inline.
- **Exercise page:** `ExerciseMedia` built in T-045 but unused (grey box), steps `.fr` only, alternative shows a raw
  id, 3 chart cards instead of 5, records table reads `weightKg` where reps are expected, history re-queried on every render.
- **Custom exercise:** picker's "create" path goes to `/exercise/new` which hardcodes `pectoraux`/`barre`.
- **Home:** wordmark rendered twice, `FlatList` nested in the `Screen` ScrollView (no virtualisation), no pagination,
  pull-to-refresh, photos or undo; each `WorkoutCard` runs its own live query and bottom sheet.
- **Workout detail:** three stacked buttons instead of the ⋯ menu, no records card, no Strava line, set-type pills in
  raw hex, `toLocaleTimeString` instead of date-fns.
- Labels rendered from raw enum values or hardcoded strings where dictionary namespaces exist and are never used:
  `periods.*` (PeriodControl shows "all"), `setTypes.*`, `relative.*`, `equipment.*` on programs, `db.unavailable`.

## 6. UI kit and design register

The register is right where it is applied: black canvas, 8/12 % veils, hairlines, white action, Warm Sand only on the
active tab, springs everywhere (no `withTiming` on touchables), press feedback at pointer-down, tab bar with blur and
reduce-transparency fallback, fonts gated correctly with tabular numerals. The hub screenshot matches the board.

Deviations:
- Light theme is undermined by literals: `ExerciseMenu.tsx:95` (`#fff`/`#333`), `SetRow.tsx:174` success tint as
  a dark-only rgba, `#222` boxes in summary/exercise page/edit form, `Toggle` white thumb on the light track.
- `Stepper` long-press repeats the same value (stale closure) — the T-002 criterion is ticked but false.
- `SegmentedControl` thumb is the whole view at `opacity: 0.3` (≈4 % white), not `c.s2` with a 30 % hairline.
- `Sheet` ignores `title`, sets `borderWidth` without a colour, and `useSheetPushBack` is broken and unused.
- `Field` and the logger title input have no `fontFamily` (system font). The `display` variant (Cabinet Grotesk)
  is used zero times: the font is loaded for nothing.
- Raised centre tab is clipped by `overflow: 'hidden'` on the bar (`AppTabBar.tsx:73`).
- Glyphs and emoji used as icons (✓ ○ ✕ ▾ ⌫ ⏱ 🏋️ 🔥) instead of `icons.tsx`; 49 `borderRadius` literals.
- rn-primitives: menus, toggles and segmented controls as plain Pressables are acceptable; the dialog is the real gap
  (no `alert` role, no focus containment). Decide and record it in `docs/STACK.md` rather than leave it implicit.

## 7. Tooling findings from the build

- bun does not run postinstall scripts, so `@shopify/react-native-skia` never downloaded its binaries and
  `pod install` fails. Add `"trustedDependencies": ["@shopify/react-native-skia"]` to `package.json` (or run
  `bunx install-skia` before `pod install`). `pod install --repo-update` was also needed for RevenueCat.
- The dev client auto-connects to `localhost:8081`. If another project's Metro is on 8081 (Ubod's was, for three days),
  PRSET loads the wrong bundle and shows that project's errors.
- `experimentalBlurMethod` on `BlurView` is deprecated in SDK 57; use `blurMethod`.
- `xcrun simctl openurl` shows an "Ouvrir dans PRSET ?" system prompt on iOS 26; deep links can't be scripted
  without a tap tool.

## 8. Recommended changes before the next overnight run

1. **Re-open** T-052, T-043, T-031, T-018, T-020, T-021 (routine update), T-050/T-051 (menus, records, media) with the
   gaps above pasted into their Notes. Mark T-025's device test as unverified.
2. **Make the check stricter** so the loop cannot pass with this kind of drift:
   - `eslint --max-warnings 0` in `bun run check` (hex literals, unused imports and `require()` become errors).
   - A bun test that every `t('…')` key in `src/` exists in `fr.json` (the 33 missing keys would have failed it).
   - Forbid `defaultValue` in `t()` calls (grep in the same test).
3. **Add to CLAUDE.md hard rules:** never tick an acceptance criterion you have not verified in code; if a library
   feature cannot be built, leave the box unticked, write why in Notes and set `blocked`; never add a dependency
   without adding it to `docs/STACK.md` in the same commit; use `docs/screens/*` keys only.
4. **Mount overlay hosts inside `logger/_layout.tsx`** or drop `presentation: 'fullScreenModal'`; confirm on device.
5. **Wrap multi-row writes in `db.transaction`** and rewrite the per-workout scans as joins before T-071.
6. Decide whether the silhouette gets real anatomical paths (commissioned or traced) or stays a labelled placeholder.

## 9. Board versus app (why it looks different)

Values read from the board (`design/PRSET-Planche.dc.html`, inline styles of the 3.1 Hub, 3.2 Logger and tab bar, plus
the design-system cards in `design/ds-*.mjs`) against the code. The board was declared the pixel reference in
`docs/DESIGN.md`; the app followed `tokens.ts` where the two disagree.

| Element | Board | App |
|---|---|---|
| Screen title | Cabinet Grotesk Medium 34, line 1.05, tracking −2 % | Inter Bold 22 (`Text variant="title"` in `Screen.tsx`); the display face is loaded and never used |
| Screen margins | 20 | 16 (`screenMargin`) |
| Primary CTA | h56, radius **8**, 17/700, tracking −4 % | h56, radius **16**, 17/600 |
| Secondary "Répéter la dernière séance" | h48, veil 8 % with inset hairline 18 %, radius 8, ↺ glyph, 15/600 | h44 outline (white edge), radius 16, no glyph |
| Ghost buttons | radius 4 ("the radius separates action levels, not colour") | radius 16 / 12 |
| Routine card | chrome material, hairline 16 %, radius 12, padding 16; title 18/600; one-line exercise list 12 #999; "il y a 3 j" 11 + Démarrer h36 radius 12 veil | `Card` radius 16, flat veil; title 17; caption 13; Démarrer h36 radius 12 (matches) |
| "Mes routines" row | micro-caps label + "Dossiers" link on the right | label only |
| Tab bar | h84, rgba(18,18,20,.9) + blur 24, 1-px top rule 10 %, icons 24 #999, labels 10/600 sentence case; centre: 56 white disc raised 30 with a drop shadow, "Séance" label under it | h56 + inset, blur 40, labels 11 uppercase, centre raised 14 with a 2-pt Warm Sand ring when focused, no shadow |
| Logger app bar | one row: ✕ 40 · title 17/600 stacked over chrono 18/600 tabular #999 · Terminer h36 radius 12 green · ⋯; bg rgba(28,28,30,.72) + blur 20 | two rows (56 + 32) with a hairline rule; title 18; chrono on its own row (and the overflow bug B7) |
| Rest banner | inside the list, margin 12, radius 12, rgba(44,44,46,.9) + hairline 12 %; ring 40; label 10 caps; time 22/700; −15/+15/Passer h32 radius 9 veil | full-width 64-pt strip under the header with a hairline rule (as `docs/DESIGN.md` says: the doc and the board disagree here) |
| Set table | inside the exercise card: header row in micro caps, rows radius 10, KG/REPS fields h40 radius 12 on veil 12 % + hairline, Number 18; pill 28; ✓ 32 with 1.5-pt ring | exercise `Card` radius 16; fields h48 radius 12; pill 28 and ✓ 32 (match); rows painted red (B5) |
| Numeric keyboard | 358 wide, rgba(29,32,39,.94) + blur 30, keys h56 radius 12 on veil 7 %, toolbar 44 | matches the anatomy (280 / 44 / 72×56) |

Two causes, in order of weight:
1. **The base kit encoded spec 11.4 rather than the board.** `tokens.ts` has `title` = Inter Bold 22 and `radius.lg` = 16,
   `Screen` renders titles with `title`, and `Button` uses `radius.lg` for every size. The board uses the display face at
   34 for screen titles and radii of 8 (CTA), 4 (ghost), 12 (cards, controls). That is a base-commit mistake, not the
   overnight model's.
2. **The overnight model never opened the board.** Where the board and tokens agree (tab bar height and raise, header
   structure, secondary button material, card padding, "Dossiers" link, shadow under the centre disc) it still built
   something else.

Fix in one pass, kit first, so every screen snaps to the board without touching each screen: add a `screenTitle`
type token (display face, 34/36, −2 %), set `screenMargin` 20, replace the single `radius.lg` on buttons with
cta 8 / ghost 4 / control 12, make `secondary` a veil with an inset hairline, set `Card` radius 12, rebuild `AppTabBar`
to 84 with the centre disc raised 30 and shadowed, collapse `LoggerHeader` to the one-row layout, and move the rest
banner into the list. Then paste this table into `docs/DESIGN.md` under "Anatomy references" so the numbers exist
where the model reads them.

## 10. Outcome (2026-09-04, 00:40)

Orchestrated run after this audit: F-001 → F-012 and the reopened T-052/T-043 were executed one by one
(OpenCode, tester-verified), then the remaining 27 feature tickets in parallel worktrees (three at a time,
Muse Spark 1.3 on the Go plan), each merged into `main` only after `bun run check` passed on the merge.

- Tickets: 69 done, 3 blocked with a written reason (T-113 iOS HealthKit: `react-native-health` is
  incompatible with RN 0.86 New Architecture, Android Health Connect kept; T-114 Live Activity: needs a
  native widget and a new dependency, pure fallback shipped; T-115: EAS builds need credentials, docs
  and policy site delivered).
- `main`: 525 tests, 0 lint warnings, typecheck green, 179 commits ahead of GitHub, 36 merge commits.
- Verified on the simulator: hub, exercises tab, exercise page with the anatomical silhouette, charts,
  profile, onboarding intro. Everything marked `// TODO(visual)` in the tickets still needs a device.
- Known leftovers: `package.json` keeps an `expo.doctor` exclude for the removed `react-native-health`;
  `T-053` shortcuts and dashboard drag were fixed in F-012 but not re-screenshotted.

## 11. Completeness pass (2026-09-04, 09:40 → 12:30)

Second orchestrated run, after the user asked for the whole app to be finished "with all the details, backgrounds and margins".

**Method.** Ten read-only audit agents (one per screen spec zone, one for chrome/backgrounds/margins, later two for the
vendored `.agents/skills` best practices) compared every element of `docs/screens/*.md` and the board table with the
code and produced ~400 concrete gaps. The gaps were cut into 75 file-scoped tickets (`tickets/G-001…G-075`,
`tickets/INDEX.md` §E12): kit first (G-001/002), then screen zones, then performance, motion, router hygiene and
token-drift sweeps, then six rounds of simulator findings. Eight OpenCode workers (Muse Spark 1.3, Go plan) pulled
tickets from a shared queue in reusable worktrees; a merge loop merged each finished branch with `bun run check`;
conflicts were re-merged by a resolver run. The simulator was driven with `agent-device` (open, press, fill,
screenshot, deep links) on seed data from the new `/dev/seed` screen (G-056).

**Result.** 75/75 tickets done and merged; `main` green (0 lint warnings, typecheck, 618+ tests); every screen
checked on the simulator in dark and light themes with real data: onboarding end to end, hub, home, workout detail,
logger (keyboard, rest banner, minimise banner, finish sheet, summary), routines (folder, editor, programs),
exercises (list, search, page tabs, editor), profile (counters, dashboard, calendar, history, records), body (hub,
weight detail), settings (every page, danger zone wipe), support.

**Fixed along the way (found only on the simulator).** Dead card tap (nested Pressables in `Chip`), see-through
numeric keyboard, raw floats and 2-decimal lb everywhere, `{{weight}}` never interpolated, set index missing,
duplicate silhouette, wrong chart headline end, edge-to-edge routines rows, folder swallowing its children for
VoiceOver, sheets rendered above the `ThemeProvider` (crash on "Nouveau dossier" and on the wipe confirmation),
sheets hidden under the keyboard, save exit landing on the hub, GO_BACK crash on a cold `/logger`, `1M`+`8S` period
controls, no back control on calendar/history/records, settings back on the right, segmented rows clipping,
LogBox warnings covering the tab bar.

**Still to check by a human on a device** (cannot be verified from the simulator or the code): Google Drive round
trip, Strava OAuth, HealthKit/Health Connect, camera/photo library permissions and progress photos, notifications
permission prompts, haptics, the RevenueCat purchase, share sheets, Live Activity, 130 % font scale on the logger
and summary.

**Leftovers noted, not ticketed:** the backup onboarding step still uses a "☁︎" text glyph (should be `IconCloud`
64 in a 96 circle like the bell); the home empty state's "Enregistrer une séance passée" ghost is a full-width
footer rather than a link under the CTA; the `PushNotificationIOS` invariant was seen once after validating a set
and could not be reproduced (G-068 added a guard); `expo.doctor` still excludes the removed `react-native-health`.

## 12. Polish pass E13 (2026-09-04, 13:30 → 17:30)

**Scope.** The user's device-test polish list: Expo UI drop-ins (sheet, menu, date picker), native large-title
headers, logger as a native sheet modal with the exercise page stacked on it, GymVisual GIFs from
hasaneyldrm/exercises-dataset, demo data without the `[SEED]` tag, no profile photo / share, warm accent gone,
the board's lava glow, onboarding screens to the board, crashes (⋯ menu, delete in session, set-row swipe),
Live Activity module. Tickets H-001…H-024, 8 Muse Spark 1.3 workers + the orchestrator for the fix-ups.

**Outcome.** 24/24 merged on `main`, 646 tests, lint clean. Verified on the iPhone 17 Pro simulator (iOS 26.4):
native menus (routine ⋯, home ⋯), sheets above the keyboard (note, type-to-confirm wipe, folder), native time
picker, logger modal + stacked exercise modal with GIF header, swipe-to-delete without crash, onboarding intro
mock / questionnaire progress bar / frequency step to the board, wipe → onboarding → done screen, large titles
collapsing on scroll screens, glow as four radial blobs at board opacities, chrome cards, no LogBox banner.

**What went wrong in the pipeline (fixed).** (1) The merge loop accepted branches with no code: OpenCode died at
start with "database is locked" (H-002), quit after a rejected `/tmp` write (H-015) or after reading (H-018), and
their empty branches were merged as "OK" — `merge-ticket.sh` now refuses branches whose diff has no code, and
`worker.sh` commits leftovers. (2) H-013's typed hrefs broke when the tabs moved into route groups — the check now
regenerates `.expo/types/router.d.ts` before running. (3) A `bun test` hang (module-loader deadlock between two test
files) blocked the H-015 merge — fixed with `src/lib/wipe-hooks.ts`; the loop needs a watchdog.

**Why E13 took the whole afternoon.** The requests were cross-cutting (headers on every screen, accent everywhere,
sheets everywhere, Screen chrome): a dozen tickets edited `Screen.tsx`, `tokens.ts`, `_layout.tsx` and the i18n
files at the same time, so three sequential conflict-resolution rounds were needed. Worker count was never the limit.

**Open after the pass.** Fixed screens with list controls (Accueil, Routines, Exercices) keep a static large title
(their list is not the first descendant RNScreens looks for); deep-linked sub-screens in nested stacks have no back
affordance; GymVisual media needs the user's own licence before a store build; Live Activity untestable on this Mac.
