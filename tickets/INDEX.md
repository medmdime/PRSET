# PRSET — Ticket index (work queue)

Work top to bottom. A ticket is available when its status is `todo` and every dependency is `done`.
Statuses: `todo` · `doing` · `blocked` · `done`. Keep this table in sync with the ticket files.
Estimates: S ≈ 1–2 h · M ≈ 2–4 h · L ≈ 4–8 h for a focused agent.

## E0 · Base

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-001](T-001-fonts.md) | Fonts: Inter + Cabinet Grotesk loading, splash gate | — | S | done |
| [T-002](T-002-ui-primitives.md) | UI primitives: Sheet, Toast+Undo, Chip, Segmented, Field, Toggle, Stepper, IconButton, EmptyState, Skeleton, ConfirmDialog | T-001 | L | done |
| [T-003](T-003-repositories.md) | Repositories for every aggregate + `recomputeRecords`, tested on bun:sqlite | — | L | done |
| [T-004](T-004-tab-bar-chrome.md) | Tab bar chrome: blur, raised centre Séance item, icons, banner slot | T-001 | M | done |
| [T-005](T-005-notifications-lib.md) | Notifications lib: explanation-before-prompt, local scheduling helpers | — | S | done |

## E1 · Logger (the heart — spec 03 & 13)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-010](T-010-active-workout-store.md) | Active workout store persisted to SQLite, restore on launch, chrono, default titles | T-003 | M | done |
| [T-011](T-011-hub-seance.md) | Hub Séance 3.1: start empty, in-progress card, routines with Démarrer, folders, repeat last | T-010, T-002 | M | done |
| [T-012](T-012-logger-screen.md) | Logger screen 3.2: header, exercise blocks, block menu, footer | T-010, T-002, T-013 | L | done |
| [T-013](T-013-exercise-picker.md) | Exercise picker 3.3: search, filters, sort, multi-select with order counter, superset add | T-002, T-003 | L | done |
| [T-014](T-014-set-row.md) | SetRow 13.3: columns by type, previous placeholders, ✓ at press-down, type popover, swipe delete + undo, live 🏆 | T-012 | L | done |
| [T-015](T-015-numeric-keyboard.md) | Custom numeric keyboard 13.4: non-modal sheet, steppers, toolbar, Suivant→✓ focus flow | T-014 | L | done |
| [T-016](T-016-rest-timer.md) | Rest timer 13.5: banner + plate ring, ±15/Passer, quick set, priorities, background notification | T-012, T-005 | L | done |
| [T-017](T-017-plate-calculator.md) | Plate calculator 13.9: drawn bar, per side, inventory, Appliquer | T-015 | M | done |
| [T-018](T-018-minimised-banner.md) | Minimised workout banner 13.8 + minimise/expand gesture (1:1, velocity decides) | T-012, T-004 | M | done |
| [T-019](T-019-supersets.md) | Supersets 3.7: create/break, colour bars, grouped reorder, timer after last | T-014, T-016 | M | done |
| [T-020](T-020-reorder-and-workout-settings.md) | Reorder exercises (drag), adjust start time, workout settings sheet, abandon | T-012, T-002 | M | done |
| [T-021](T-021-finish-and-summary.md) | Finish flow 13.6/13.7: unvalidated modal, Summary, save + PRs + aggregates, routine update diff | T-014, T-003 | L | done |
| [T-022](T-022-pr-celebration.md) | PR celebration: gold disc slam, glow, success haptic, records list | T-021 | M | done |
| [T-023](T-023-share-image.md) | Share image 3.11: 9:16 & 1:1 templates, save / share sheet / Instagram | T-021 | M | done |
| [T-024](T-024-edit-past-workout.md) | Edit / delete past workout, save as routine, repeat | T-021, T-051 | M | done |
| [T-025](T-025-logger-edge-cases.md) | Keep awake, 8 h auto-finish prompt, 150-set cap, restore after kill | T-012 | S | done |

## E2 · Routines (spec 04)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-030](T-030-routines-tab.md) | Routines tab 2.1: folders, cards, menu, drag reorder | T-003, T-002 | M | done |
| [T-031](T-031-routine-editor.md) | Routine editor 2.2: targets per set (fixed / range / duration / distance), rest, supersets, unsaved guard | T-013, T-030 | L | done |
| [T-032](T-032-routine-detail.md) | Routine detail 2.3: targets, silhouette, estimated duration, Démarrer | T-031, T-043 | S | done |
| [T-033](T-033-programs-library.md) | Programs 2.4/2.5: bundled `programs.json`, grid + filters, program page, copy to routines + folder | T-030, T-044 | M | done |
| [T-034](T-034-routine-share-file.md) | Routine export/import as `.prset-routine.json` + deep link "Ajouter à mes routines" | T-031, T-112 | S | done |
| [T-035](T-035-start-from-routine.md) | Start from routine: targets as placeholders, previous beats target, update proposal | T-011, T-021, T-031 | S | done |

## E3 · Exercises (spec 05, 15)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-040](T-040-exercises-tab.md) | Exercises tab 4.1: unified index, search, filters, sort, Perso badge | T-003, T-002 | M | done |
| [T-041](T-041-exercise-page.md) | Exercise page 4.2: À propos · Historique · Graphiques · Records | T-040, T-043, T-052 | L | done |
| [T-042](T-042-custom-exercise-form.md) | Create/edit custom exercise 4.3 (closed dropdowns, photo, archive) | T-040 | M | done |
| [T-043](T-043-silhouette.md) | Anatomical silhouette SVG (front/back, 16 regions, primary/secondary, heatmap) | F-002 | M | done |
| [T-044](T-044-catalog-data.md) | Catalogue data: ≥ 300 exercises, aliases, instructions for the 150 core, programs.json | — | L | done |
| [T-045](T-045-exercise-media.md) | Exercise media loader (CDN key → URL, disk cache, placeholder) | T-040 | S | done |

## E4 · Home, stats, profile (spec 02 adapted, 06)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-050](T-050-home-journal.md) | Accueil = journal: streak header + sheet, own workout cards, empty states, ad slot | T-003, T-002, T-021 | M | done |
| [T-051](T-051-workout-detail.md) | Workout detail: silhouette, set tables with 🏆, actions | T-050, T-043 | M | done |
| [T-052](T-052-charts.md) | Chart components (victory-native): line + cursor, bars + goal, donut, heatmap, calendar, period control | T-002, F-002 | L | done |
| [T-053](T-053-profile-tab.md) | Profile tab 5.1 + edit 5.2 | T-002, T-003 | M | done |
| [T-054](T-054-dashboard.md) | Dashboard 5.3: all 8 cards, `repo/stats.ts` tested | T-052, T-053, T-043 | L | done |
| [T-055](T-055-calendar-history.md) | Calendar 5.4 + History 5.5 + log a past workout | T-052, T-053 | M | done |
| [T-056](T-056-all-records.md) | All records screen (filter by exercise / type) | T-053 | S | done |

## E5 · Body (spec 07)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-060](T-060-measurements.md) | Measurements home 5.6, entry sheet 7.2, detail 5.7 (MA7, goal) | T-052, T-053 | L | done |
| [T-061](T-061-progress-photos.md) | Progress photos 5.8: gallery, add, comparator slider, export | T-060 | M | done |
| [T-062](T-062-reminders.md) | Weigh-in + workout reminders (settings + scheduling) | T-005, T-110 | S | done |

## E6 · Onboarding & import (spec 01)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-070](T-070-onboarding.md) | Onboarding 0.1–0.11 (no auth): intro, username/avatar, questionnaire, permissions, import question, backup proposal, end | T-002, T-005 | L | done |
| [T-071](T-071-csv-import.md) | Hevy / Strong CSV import: parsers (tested on fixtures), preview, auto-map, manual mapping, background import | T-003, T-002, T-070 | L | done |
| [T-072](T-072-export.md) | Export CSV + JSON backup via share sheet; clear media cache | T-003 | S | done |

## E7 · Sync to Google Drive (docs/ARCHITECTURE §5)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-080](T-080-google-signin.md) | Google Sign-In with `drive.appdata` scope, account card in Réglages | T-002 | M | done |
| [T-081](T-081-backup-format-and-merge.md) | Backup file format + row-LWW merge engine + apply (pure, tested) | T-003 | L | done |
| [T-082](T-082-drive-sync-engine.md) | Drive client (appDataFolder, etag) + triggers + status + restore on fresh install | T-080, T-081 | L | done |
| [T-083](T-083-photo-sync.md) | Photo binaries sync (lazy, wifi-first) | T-082, T-061 | M | done |

## E8 · Support (open-source model — no ads, no subscription)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-091](T-091-support-screen.md) | Support screen (Yuka-style): 3 one-time levels 5 € · 10 € · 20 € via RevenueCat, restore, BMC link, entry points | T-110 | M | done |

## E9 · Strava (spec 16)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-100](T-100-strava-oauth.md) | Strava OAuth in-app (direct token exchange, build-time secret) + secure tokens + settings card | T-110 | M | done |
| [T-101](T-101-strava-publish.md) | Publish queue: description builder, guards, backoff, retry UI, summary toggle, one-time prompt | T-100, T-021 | L | done |
| [T-102](T-102-strava-import.md) | Import Strava cardio activities into the calendar (V1.1) | T-100, T-055 | M | done |

## E10 · Settings, polish, release

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [T-110](T-110-settings.md) | Settings (spec 09 adapted): every section bound to `useSettings`, plates inventory, danger zone | T-002 | L | done |
| [T-111](T-111-theme-and-a11y.md) | Light theme polish, smooth theme transition, reduce-transparency / contrast, font scale audit | T-110 | S | done |
| [T-112](T-112-deep-links-and-branding.md) | Deep links, app icon, splash, wordmark | T-004 | S | done |
| [T-113](T-113-health.md) | Apple Health / Health Connect (V1.1) | T-060, T-110 | M | blocked |
| [T-114](T-114-live-activity.md) | Live Activity / Dynamic Island timer + Android persistent notification (V1.1) | T-016 | L | blocked |
| [T-115](T-115-release-prep.md) | Happy-path checklist, EAS profiles, privacy policy page, store metadata | all E1–E10 | M | blocked |

## E11 · Audit fixes (2026-09-03) — run these before any remaining E1–E10 ticket

Source: `docs/audits/2026-09-03-mid-session-audit.md`. Commit `2e41e43` already closed blockers B1–B5,
B7–B12; the tickets below cover what is still open. T-052 and T-043 are reopened (their output was a placeholder).

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [F-001](F-001-guardrails-and-lint-zero.md) | Guardrails: lint to zero warnings, i18n key test, no `defaultValue`, trusted deps | — | M | done |
| [F-002](F-002-kit-to-board.md) | Kit realignment to the board: screen title, radii, buttons, cards, margins | F-001 | M | done |
| [F-003](F-003-kit-defects.md) | Kit defects: Stepper, Segmented, Sheet, Field, Toggle, own Toast, icons, hit slop, light theme | F-002 | L | done |
| [F-004](F-004-chrome-to-board.md) | Chrome to the board: tab bar, minimised banner (still clipped), logger header, rest banner | F-002 | M | done |
| [F-005](F-005-data-hardening.md) | Data hardening: transactions, joins, edit-path recompute, typed `db`, single migration source | F-001 | L | done |
| [F-006](F-006-logger-defects.md) | Logger defects: keyboard, set-type popover, menus, picker, timer, gestures, targets | F-003, F-004 | L | done |
| [F-007](F-007-summary-and-celebration.md) | Summary and celebration to spec | F-005, F-006 | M | done |
| [F-008](F-008-routines-to-spec.md) | Routines to spec: editor blocks and targets, folders, menus, programs, detail | F-003, F-006 | L | done |
| [F-009](F-009-exercises-home-detail.md) | Exercises, home and workout detail to spec | T-052, T-043, F-003 | L | done |
| [F-010](F-010-perf-and-code-health.md) | Performance and code health: queries, N+1 hooks, route size, tokens everywhere | F-005, F-009 | M | done |
| [F-011](F-011-tester-fixups.md) | Tester fix-ups after the E11 pass: rollback test, chart labels, media placeholder, hidden menu items | F-010 | S | done |
| [F-012](F-012-visual-fixups.md) | Visual fix-ups from the simulator pass: profile tiles, duplicate gear, picker squares, dashboard drag, temporary mounts | T-054, T-056, T-061, T-111 | S | done |

## E12 · Completeness pass (2026-09-04) — small tickets, run in parallel, kit first

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| G-001 | Kit additions (icons, Screen back, Field prefix, Button loading, Stepper a11y) | — | S | done |
| G-002 | Kit fixes (Toggle, SegmentedControl, Section, micro, DragList, ChartFrame, periods) | — | S | done |
| G-003 | Onboarding backup and restore flow to spec (shared RestoreFlow) | G-001, G-002 | S | done |
| G-004 | Onboarding import and permissions screens to spec | G-001, G-002 | S | done |
| G-005 | Onboarding questionnaire steps to spec (frequency stepper, preview animation, cards radius) | G-001, G-002 | S | done |
| G-006 | Onboarding done and profile steps to spec | G-001, G-002 | S | done |
| G-007 | Onboarding shell: chrome app bar, icon back, gestures, animated progress, dock clearance | G-001, G-002 | S | done |
| G-008 | Onboarding intro pager to spec | G-001, G-002 | S | done |
| G-009 | Home workout card to spec | G-001, G-002 | S | done |
| G-010 | Home list screen to spec (pagination, anchored menu, margins, delete keys, undo) | G-001, G-002 | S | done |
| G-011 | Workout detail screen shell to spec (back, docked CTA, redirect, viewer) | G-001, G-002 | S | done |
| G-012 | Workout detail blocks to spec (table, records, muscles, description, photos, order) | G-001, G-002 | S | done |
| G-013 | Home streak badge and support card to spec | G-001, G-002 | S | done |
| G-014 | Logger summary screen to spec | G-001, G-002 | S | done |
| G-015 | Logger celebration and share screens to spec | G-001, G-002 | S | done |
| G-016 | Logger set table to the board (gap, radius, tint, ring, header tone, ✓ header key) | G-001, G-002 | S | done |
| G-017 | Numeric keyboard to the board (key veil, stepper 48, numXl, haptic, sheet radius token) | G-001, G-002 | S | done |
| G-018 | Rest timer banner to the board (label 10 caps, radius 9, action type, context caption, custom names) | G-001, G-002 | S | done |
| G-019 | Logger exercise block and settings sheet to spec | G-001, G-002 | S | done |
| G-020 | Logger exercise menu: bar options and in-place superset selection | G-001, G-002 | S | done |
| G-021 | Logger chrome leftovers: reorder screen, hub Répéter, header chevron, minimise gesture, past chrono | G-001, G-002 | S | done |
| G-022 | Plate calculator sheet to spec (custom bar, i18n lists, drawing a11y) | G-001, G-002 | S | done |
| G-023 | Exercise picker and row to spec (title, returnTo, sort menu, no debounce, dock, a11y, margins) | G-001, G-002 | S | done |
| G-024 | Exercises tab list: persisted sort, layout maths, result-count announce | G-001, G-002 | S | done |
| G-025 | Exercise page shell and About tab to spec | G-001, G-002 | S | done |
| G-026 | Exercise Charts tab to spec (1M period, tooltip link, deltas, previous best, cardio toggle, tonnes) | G-001, G-002 | S | done |
| G-027 | Exercise Records and History tabs to spec | G-001, G-002 | S | done |
| G-028 | Custom exercise editor to spec | G-001, G-002 | S | done |
| G-029 | Routines tab to spec (order, active-workout dialog, app-bar icons, explorer card, single scroll, folder drag, loading, margins) | G-001, G-002 | S | done |
| G-030 | Routine editor to spec (header actions, target sheet, target rows, add-set, empty state, save exit) | G-001, G-002 | S | done |
| G-031 | Routine detail, menu, move sheet and folder row to spec | G-001, G-002 | S | done |
| G-032 | Programs grid and program detail to spec | G-001, G-002 | S | done |
| G-033 | Routine import as a sheet with the spec keys | G-001, G-002 | S | done |
| G-034 | Profile header to spec (3 counters, streak chip, avatar, share text, in-app browser, icon gear, shortcut tone) | G-001, G-002 | S | done |
| G-035 | Dashboard frame and sessions / volume / reps cards to spec | G-001, G-002 | S | done |
| G-036 | Dashboard records / calendar heatmap / muscles cards to spec | G-001, G-002 | S | done |
| G-037 | Dashboard weight card uses the shared measurement entry sheet | G-001, G-002 | S | done |
| G-038 | Calendar screen to spec (today ring, a11y labels, 5 dot steps, single header, margins, locale) + hooks out of the routes folder | G-001, G-002 | S | done |
| G-039 | History and records screens to spec (swipe delete, titles, pagination, margins, copy) | G-001, G-002 | S | done |
| G-040 | Profile edit form to spec | G-001, G-002 | S | done |
| G-041 | Body hub screen to spec (reminder row, back, one empty state, tile quick-add, skeleton, sparkline, delta tone, no bottom CTA, health caption, font scale) | G-001, G-002 | S | done |
| G-042 | Measurement entry and goal sheets to spec | G-001, G-002 | S | done |
| G-043 | Measurement detail screen to spec (back, chart a11y, goal reached, skeleton, history rule + trash, raw points, goal key) | G-001, G-002 | S | done |
| G-044 | Progress photos grid, tile, viewer and add sheet to spec | G-001, G-002 | S | done |
| G-045 | Photo compare screen and slider to spec | G-001, G-002 | S | done |
| G-046 | Weigh-in reminder sheet, notifications page explainer, previews, time picker | G-001, G-002 | S | done |
| G-047 | Settings › Séance page to spec (Autre bar, rest wheel, sound preview, plate inventory sheet) | G-001, G-002 | S | done |
| G-048 | Google backup card and backup page to spec (intro block, Google button, restore entry, rows, totals, double confirm, Wi-Fi toggle, feedback, error keys, offline banner) | G-001, G-002 | S | done |
| G-049 | Settings › Données page to spec (sections, last import, cache size, export toast, keys, import entry) | G-001, G-002 | S | done |
| G-050 | Settings index, about, licences, integrations, back button, segmented rows, Strava queue key | G-001, G-002 | S | done |
| G-051 | Appearance fade, a11y rows, danger confirmation sheet, full wipe | G-001, G-002 | S | done |
| G-052 | Support screen to spec (price fallback keys, thanks + again, loading, wordmark, hero bleed, label offset, tier emoji) | G-001, G-002 | S | done |
| G-053 | CSV import wizard to spec (parsing state, back, skip, source rows, error body, mapping tap, chips, muscle autre, retry, Progress primitive, sizes, tokens) | G-001, G-002 | S | done |
| G-054 | Permission explainer for photos and camera (P2) wired into photo pickers | G-001, G-002 | S | done |
| G-055 | Chrome to the board: tab bar blur and shadow, centre label tone, toast radius and inset, Field s2 and type, Chip s2 | G-001, G-002 | S | done |
| G-056 | Dev seed data screen (/dev/seed) for testing populated screens | G-001, G-002 | S | done |
| G-057 | Performance: active-workout store, workout tree query, rest-timer tick, batched bests | G-014, G-016, G-017, G-020, G-021 | S | done |
| G-058 | Performance: logger components (chrono scope, keyboard commits, timers, gesture memo, selectors, blur commits) | G-014, G-016, G-017, G-019, G-020, G-021, G-022, G-057 | S | done |
| G-059 | Performance: long lists (exercises, records, calendar, history, home, routines, photos) and thumb timer | G-010, G-023, G-024, G-029, G-038, G-039, G-044 | S | done |
| G-060 | Performance and hygiene: render-time side effects, unstable defaults, blur commits, expo-image, Metro tree shaking | G-013, G-015, G-028, G-030 | S | done |
| G-061 | Motion polish from the expo-animation skill (UI-thread gestures, velocity hand-off, easing tokens, reduce motion, no layout-prop animation) | G-016, G-017, G-018, G-021, G-026, G-043, G-045, G-055 | S | done |
| G-062 | Press feedback on every row and card; haptics opt-in only | G-009, G-023, G-034, G-044, G-050 | S | done |
| G-063 | Router hygiene from the expo-router skill (modals, duplicate route, typed hrefs, native intent, not-found, Protected, dismissAll, param validation, anchors, dev guard, ROUTES.md) | G-010, G-011, G-015, G-021, G-025, G-029, G-031, G-032, G-033, G-041, G-050, G-051, G-053 | S | done |
| G-064 | Design-system drift: every colour, font-size, radius and off-grid spacing literal moved to tokens | G-055, G-057, G-058, G-059, G-060, G-061, G-062, G-063 | S | done |
| G-065 | Logger opens in past-log mode from `/logger?pastDate=1` | G-010, G-021 | S | done |
| G-066 | Simulator findings with seed data (card tap, number formatting, detail layout, period control, a11y roles) | G-009, G-010, G-011, G-012, G-034, G-035, G-056 | S | done |
| G-067 | Simulator findings, round 2 (keyboard panel, set rows, exercise page, routines margins, folder a11y, tab hit areas) | G-016, G-017, G-023, G-025, G-026, G-029, G-031, G-055, G-066 | S | done |
| G-068 | Simulator findings, round 3 (save exit, summary records line and a11y, keyboard height, row overflow, captions, dead handler, notification crash guard) | G-014, G-015, G-017, G-063, G-066, G-067 | S | done |
| G-069 | Simulator findings, round 4 (back affordances, period controls, chart scale, warnings banner, captions) | G-038, G-039, G-043, G-063, G-066, G-067 | S | done |
| G-070 | Simulator findings, round 5 (settings sub-pages: back on the left, segmented rows overflow, long titles) | G-050, G-047, G-051 | S | done |
| G-071 | Simulator findings, round 6 (sheet portal outside ThemeProvider crash, folder card count, empty preview lines, Stepper value size) | G-029, G-031, G-064, G-066 | S | done |
| G-072 | Editor app bars (compact modal header) and a dev-tools entry in À propos | G-028, G-030, G-050, G-056 | S | done |
| G-073 | Sheets with text fields: keyboard avoidance and accessibility exposure | G-071 | S | done |
| G-074 | Onboarding dock stays reachable above the keyboard | G-006, G-007 | S | done |
| G-075 | Onboarding shell: progress bar overlaps the back button | G-007 | S | done |

## E13 · Polish before the device test (2026-09-04, afternoon)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| H-001 | Home card ⋯ menu crashes (maximum update depth) — rebuild the anchored menu | G-010, G-066 | S | done |
| H-002 | Remove the Warm Sand accent: active tab and every GOLD usage become ink/paper | — | XS | done |
| H-003 | Seed data with real names and an invisible marker | G-056, G-066 | XS | done |
| H-004 | Remove the profile photo: local-only app, initials avatar only | — | XS | done |
| H-005 | Exercise media pipeline: free-exercise-db frames as thumbnails and animated page header | G-023, G-025, G-060 | M | done |
| H-006 | Glow background (the board's lava nappe) on the main screens | G-064 | S | done |
| H-007 | Logger as a native modal card: shrink to the banner, expand back, stacked modals for exercise pages | G-019, G-061, G-063, G-065 | M | done |
| H-008 | Onboarding to the board: intro slide mock, frequency chips and preview, app bar with step counter, cloud icon | G-005, G-008, G-071, G-075 | S | done |
| H-009 | Typed hrefs: remove the last as-never casts on navigation calls | G-063 | XS | done |
| H-010 | iOS Live Activity for the rest timer (ActivityKit widget through a local Expo module) | G-057 | L | done |
| H-011 | Exercise media from the exercises-dataset (GymVisual GIFs): mapping, GIF thumbnails, animated header, 10-language names | H-005 | M | done |
| H-012 | Expo UI drop-ins: native BottomSheet, Menu and DateTimePicker replace gorhom, dropdown-menu and datetimepicker | G-073, H-001, H-007 | M | done |
| H-013 | Native stack headers with large titles on every screen | H-006, H-007, H-012 | L | done |
| H-014 | Remove the profile share (no social layer) | — | XS | done |
| H-015 | Logger: deleting an exercise or a set must not crash | G-057, G-058, G-061 | S | done |
| H-016 | Gesture crash: spring() called inside UI-thread worklets | G-061, H-015 | XS | done |
| H-017 | Live Activity: mount the widget-action listener and finish the TS wiring | H-010, H-007, H-013 | XS | done |
| H-018 | Glow that reads like the board: stronger nappe and translucent chrome cards over it | H-006, H-013 | S | done |
| H-019 | Polish fix-ups from the tester's E13 pass (accent, header blur, i18n boot, sheet dismiss) | H-002, H-012, H-013 | S | done |
| H-020 | Skia: migrate the deprecated SkPath chains to Skia.PathBuilder (LogBox banner on Profil) | — | XS | done |
| H-021 | Content too low under native large titles (double inset); stale profile-photo label | H-013, H-004 | XS | done |
| H-022 | Onboarding done screen never shown; wipe leaves the in-progress workout alive | G-063, H-008 | XS | done |
| H-023 | Glow like the board (radial blobs), large title collapses on glow screens, counters on one line | H-018, H-021 | S | done |
| H-024 | Settings root has no way back; weekday chips truncated/overlapping in the weigh-in sheet | H-013 | XS | done |

## Suggested night order (a single agent)

Audit fixes first, then the rest of the original order:

F-001 → F-002 → F-003 → F-004 → F-005 → F-006 → F-007 → F-008 → T-052 → T-043 → F-009 → F-010 → F-011 →
T-024 → T-023 → T-053 → T-054 → T-055 → T-056 → T-060 → T-061 → T-110 → T-062 → T-070 → T-071 →
T-072 → T-080 → T-081 → T-082 → T-083 → T-091 → T-100 → T-101 → T-112 → T-034 → T-111 → T-102 →
T-113 → T-114 → T-115

## E14 · Device feedback round 1 (2026-09-04, evening)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| I-001 | Logger = one modal component: full screen ↔ floating mini card, never two stacked pages | H-007, H-015 | L | done |
| I-002 | Every ⋯ is a native menu (MenuView), sheets stay only for inputs | H-012 | M | done |
| I-003 | Sheets are opaque design surfaces; the keyboard goes down easily | H-012 | S | done |
| I-004 | Haptics on every button, timer controls included | — | XS | done |
| I-005 | Exercise page: the bottom CTA floats above the home indicator | H-011, H-013 | XS | done |
| I-006 | Opening a full-body workout is slow: the logger list must render fast | H-015, H-016 | M | done |
| I-007 | Exercise GIFs and thumbnails do not show on the phone | H-011 | S | done |
| I-008 | Design-system sweep: no coloured left borders or tinted boxes | I-006 | XS | done |
| I-009 | Native headers on every page, native blur, iOS 26 glass buttons, compact title font | H-013, H-019, H-021 | M | done |
| I-010 | Bottom tab bar: transparent blur, no separator line, no shadow | H-002 | XS | done |
| I-012 | Profile charts are cropped on iPhone 15 Pro: charts measure their container | H-020 | S | done |
| I-013 | Onboarding: a « Soutenir PRSET » step with the three amounts, skippable | G-063, H-008 | S | done |
| I-014 | Background: two generated images (dark, light) with a slow drift instead of the Skia canvas | H-023 | S | done |
| I-015 | Exercise page: the name appears once (native large title), not twice | I-002, I-005, I-009 | XS | done |
| I-016 | Sheets fully opaque (handle zone), bottom inset without the tab bar on pushed screens, back label | I-001, I-003, I-009 | S | done |
| I-017 | Floating logger: drag crash (worklet), opaque mini card; exercise page: one « Ajouter » | I-001, I-005, I-015 | XS | done |
| I-018 | Floating logger: drag direction inverted, overlay could stick past full | I-001, I-017 | XS | done |
| I-019 | Floating logger: the card could stop halfway (snap on finalize) | I-018 | XS | done |

## E15 · Device feedback round 2 (2026-09-05)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| J-001 | One app-wide background: full-screen image at the root, every surface transparent, no margins, no edge | I-014, I-016 | M | done |
| J-003 | Questionnaire: level and goal need a choice to continue (« Passer » stays) | H-008 | XS | done |
| J-004 | Frequency step: the preview shows N filled days out of 7 | H-008 | XS | done |
| J-005 | Soutenir PRSET: a three-stop slider instead of the tier picker | I-013 | S | done |
| J-006 | Accueil: native large title with the streak flame in the header | J-001, H-013 | XS | done |
| J-007 | Program detail in the native header; header buttons without the odd border | I-009 | XS | done |
| J-008 | App-wide background: the navigation theme painted white over it | J-001 | XS | done |
| J-009 | Permissions / import screens painted their own ground; support hero nappe and ✕ removed | J-001, J-005, J-008 | XS | done |

## E16 · Device feedback round 3 (2026-09-05)

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| K-001 | Frequency step: drop the preview chart, smaller number that never clips | J-004 | XS | done |
| K-002 | Done screen: no more canvas, no white disc | J-001 | XS | done |
| K-003 | App background: no gap at the edges during the drift | J-008 | XS | done |
| K-004 | Floating logger: transform-based presentation on the UI thread | I-019 | M | done |
| K-005 | Never crash when the dev client lacks a native module; dev banner | H-010 | XS | done |
| K-006 | Logger keyboard: a way to close it, and faster | G-067, I-003 | S | done |
| K-007 | Set row fits 393 pt, red trash on swipe, native set-type menu | I-006, I-008 | S | done |
| K-009 | Confirmations are native alerts | — | S | done |
| K-010 | Accueil, Routines, Exercices: list-driven native large titles | H-021, J-006 | M | done |
| K-011 | Tab bar: no material, a soft gradient fading upward | I-010 | XS | done |
| K-012 | Profil charts: labels overlap on duration and repetitions | I-012 | S | done |
| K-013 | App background: still image, no drift | K-003 | XS | done |
| K-014 | Tab bar fade: content no longer readable under the labels | K-011 | XS | done |
| K-015 | Tab bar fade runs above the bar; dev banner under the status bar | K-014, K-005 | XS | done |

## E17 · Finalisation (2026-09-07) — full audit, clean build, remaining tickets

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| L-000 | The app builds from a clean checkout: stale plugin, widget target settings, Live Activity podspec | H-010, H-012, H-017 | S | done |


## E18 · Road to 1.0 (2026-10-04) — Strong-style structure and session motion, native feel, tests, docs, publish

References: `docs/STRONG-PARITY.md` (what is copied, what is not), `docs/MOTION.md` (measured motion).
Order matters: workflow tests first (they survive the restructure), then structure, motion, end-to-end tests on the
final screens, clarity and documentation, release. Tickets marked 👤 need a human (devices, store accounts).

| ID | Title | Depends on | Est. | Status |
|---|---|---|---|---|
| [M-001](M-001-clean-tree-and-baseline.md) | Clean working tree (commit the pending health / timer modules) and a recorded performance baseline | L-000 | S | done |
| [M-010](M-010-strong-motion-reference.md) | Reference from the Strong recording: `docs/MOTION.md` + `docs/STRONG-PARITY.md` | — | S | done |
| [M-002](M-002-test-strategy-and-ids.md) | Test strategy (`docs/TESTING.md`) and the test-ID registry | M-001 | S | done |
| [M-003](M-003-workflow-tests.md) | Workflow tests: 11 user journeys at store + repository level, coverage threshold | M-002 | L | done |
| [M-011](M-011-native-tabs-and-structure.md) | Five tabs in Strong's order (Profil · Historique · Séance · Exercices · Soutenir) on the native tab bar | M-003, M-010 | L | done |
| [M-012](M-012-native-sheets.md) | Details and editors open as native sheets (exercise, routine preview, workout, settings, profile, calendar, body) | M-011 | L | done |
| [M-026](M-026-keyboard-crash-and-entry.md) | Numeric keyboard: no crash on "Suivant", value not cropped, typing replaces (owner request) | M-020 | M | done |
| [M-027](M-027-custom-tab-bar.md) | Tab bar: back to the custom bar with our icons, sliding away under the session sheet (owner request) | M-020 | M | done |
| [M-028](M-028-android-date-pickers.md) | Android: date and time fields open their dialog on demand, and "date + time" picks both (blocks the Android check of M-027) | M-012 | M | done |
| [M-029](M-029-android-kit-sheets.md) | Android: the kit bottom sheet has no surface and sits at the top of the screen | M-012 | M | done |
| [M-035](M-035-owner-feedback-round.md) | Owner feedback round: sonner toasts, native iOS header buttons, routines redesign, FlashList, session motion, finish flow (owner request) | M-020 | L | blocked |
| [M-013](M-013-profile-tab.md) | Profil tab: header row, dashboard widgets, measurements entry | M-012 | M | todo |
| [M-014](M-014-history-tab.md) | Historique tab: months, workout cards, calendar and detail sheets | M-012 | M | todo |
| [M-015](M-015-workout-tab.md) | Séance tab: quick start, routines as templates in folders, preview sheet (Routines tab merged) | M-012 | L | todo |
| [M-016](M-016-exercises-tab.md) | Exercices tab: A–Z index, best set on the row, exercise sheet with four segments | M-012 | M | todo |
| [M-017](M-017-settings-tree.md) | Réglages: one list in a sheet, Strong's tree, the missing settings | M-012 | L | todo |
| [M-018](M-018-support-tab.md) | Soutenir tab (where Strong has its store) | M-011 | S | todo |
| [M-019](M-019-session-content-parity.md) | Session content: header, list ends, inline rest timer, warm-up sets | M-016, M-017 | L | todo |
| [M-020](M-020-session-sheet.md) | Session sheet: rises 1:1, docks as a bar on the tab bar, hides the tabs (measured spring) | M-011 | L | done |
| [M-034](M-034-android-sheet-pull-from-list.md) | Android: pull the session sheet down from its list | M-020 | S | todo |
| [M-021](M-021-set-row-motion.md) | Set rows: validate / add / delete animated on the UI thread | M-020 | M | todo |
| [M-022](M-022-exercise-blocks-and-reorder.md) | Exercise blocks: add, remove and reorder in place | M-020, M-021 | L | todo |
| [M-023](M-023-timer-and-keyboard-motion.md) | Rest timer and keyboard: one animation each, no per-second JS | M-020 | M | todo |
| [M-024](M-024-finish-flow-motion.md) | Finish flow: sheet → summary → celebration as one movement | M-020 | S | todo |
| [M-025](M-025-performance-budget.md) | Performance budget measured on release builds, replayable perf scenarios | M-020, M-021, M-022, M-023, M-024 | M | todo |
| [M-030](M-030-maestro-foundation.md) | Maestro foundation: reset / seed / fixed-clock entry points, scripts, first smoke flow | M-002, M-025 | M | todo |
| [M-031](M-031-e2e-logger-flows.md) | End-to-end flows: the session (10 flows) | M-030 | L | todo |
| [M-032](M-032-e2e-app-flows.md) | End-to-end flows: onboarding, history, séance, exercises, profile, body, settings, data | M-030 | L | todo |
| [M-033](M-033-ci-e2e-and-screenshots.md) | CI runs the flows; screenshot baselines for every screen, dark and light | M-031, M-032 | M | todo |
| [M-040](M-040-code-clarity.md) | Code clarity: why-comments, split large files, TSDoc on the public surface, folder READMEs | M-033 | L | todo |
| [M-041](M-041-open-source-readiness.md) | Open-source readiness: README rewrite, contributor docs, secret scan, licence audit | M-040 | M | todo |
| [M-042](M-042-user-guide.md) | User guide: how to use PRSET (FR + EN, checked against the app's labels) | M-033 | M | todo |
| [M-043](M-043-website.md) | Website: landing, guide, privacy, changelog — built from the repository, not deployed | M-041, M-042 | M | todo |
| [M-050](M-050-builds-and-device-run.md) | 👤 Preview builds and the human device run (closes T-113, T-114, T-115) | M-041, M-042 | M | todo |
| [M-051](M-051-publish.md) | 👤 Publish 1.0: stores, website, public repository, tagged release | M-050, M-043 | M | todo |
