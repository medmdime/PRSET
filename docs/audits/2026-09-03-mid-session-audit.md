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
