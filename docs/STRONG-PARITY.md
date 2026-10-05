# PRSET — Structure and feature parity with Strong

Source: a screen recording of Strong 6.5.0 walked through feature by feature (2026-10-04). This file is the
written inventory of that recording, so the tickets of epic E18 can be implemented without the footage.

**What is copied:** the information architecture (five tabs, what lives where), the way details and editors open
as modals over the current place, the settings tree, and the feature list.
**What is not copied:** colours, typography, icons, illustrations, wording, exercise media. Those are PRSET's own
(`docs/DESIGN.md`, `src/theme/tokens.ts`, `src/i18n`). Nothing in PRSET is paywalled, there is no account, and
there is no store — the fifth tab is the support screen.
**Native first:** where Strong draws a custom control, PRSET uses the platform's (native sheets, native menus,
native segmented control, native switches). The tab bar is the exception: the platform's bar was tried (M-011) and
the owner preferred the app's own, with its icons (M-027). When the native component cannot do the job, the kit
component is used and the ticket's Notes say why. The app must stay functional on both platforms either way.

Legend — **Have**: exists in PRSET today · **Move**: exists, lives elsewhere · **Add**: missing · **Skip**: not for 1.0.

## 1. Tabs

| # | Strong | PRSET today | PRSET target | Ticket |
|---|---|---|---|---|
| 1 | Profile | `(profile)` — last tab | **Profil** — first tab | M-011, M-013 |
| 2 | History | `(home)` journal — first tab | **Historique** | M-011, M-014 |
| 3 | Start workout (+ icon, centre) | `(workout)` hub, raised centre disc | **Séance** | M-011, M-015 |
| 4 | Exercises | `(exercises)` | **Exercices** | M-011, M-016 |
| 5 | Store | — (support is a settings page) | **Soutenir** | M-011, M-018 |
| — | — | `(routines)` tab | merged into Séance (templates section) | M-015 |

## 2. Profil

| Strong | Status | Target |
|---|---|---|
| Large title, settings gear + measurements ruler in the top-left | Move | header buttons: settings, measurements |
| Account warning banner | Skip | no account |
| Header row: avatar, name, "211 workouts", chevron → profile editor card | Have (edit screen) | row opens the editor as a sheet |
| Profile editor: photo, name, goal, account, password, third-party sign-in, delete account | Have (partly) | name, goal, weekly target; no account block; Google backup lives in Settings › Sync |
| "Dashboard" heading with "+ Widget" | Have (8 cards, order + hidden in `dashboardLayout`) | "+ Widget" opens the add/remove/reorder sheet |
| Locked "charts are PRO" card | Skip | all charts are free |
| Measurements: sectioned list (core: weight, body fat, caloric intake · body parts), "+" per row | Have (`body/`) | opens as a sheet; "+" opens the entry sheet; progress photos stay as a PRSET extra |

## 3. Historique

| Strong | Status | Target |
|---|---|---|
| Large title, "Calendar" action top-right → calendar card (months scrolling vertically, today filled) | Move (`profile/calendar`) | header action opens the calendar sheet |
| Sections by month ("MARCH 2025") | Add | month section headers in the journal list |
| Workout card: title, ⋯, date, duration · volume · PR count, two columns "Exercise / Best set" | Have (home card) | align the card content to this anatomy |
| Card ⋯ menu: edit, save as template, perform again, share, delete | Have | native menu, same five actions |
| Tap a card → workout detail card: time and date, stats, per exercise the sets with a 1RM column, "Edit" | Have (`workout/[id]`) | opens as a sheet |
| Edit → the session sheet in edit mode ("Edit workout" + Save) | Have | unchanged |
| — | PRSET extra | streak badge stays in the Historique header |

## 4. Séance (start)

| Strong | Status | Target |
|---|---|---|
| Large title, search icon → "Search templates" full modal with a 2-column grid | Add | header search over routines and bundled programs |
| What's-new banner (dismissible) | Skip | — |
| Apple Watch block | Skip | no watch app |
| "Quick start" + full-width primary button "Start an empty workout" | Have | unchanged position: first thing on the screen |
| "Templates" heading with "+ Template", new-folder button, ⋯ | Move (routines tab) | same three actions in the section header |
| Folder groups ("My templates (3)") with their own ⋯, collapsible | Have (folders) | folders become collapsible groups here |
| Template cards in a 2-column grid: name, ⋯, exercise summary (3 lines), last performed date | Move | routine cards in this anatomy |
| "Example templates (5)" group | Have (programs library) | bundled programs as the last group; setting to hide it |
| Tap a template → preview card: "Last performed", exercise rows (thumbnail, "4 × name", muscle, "?"), primary "Start workout", "Edit" top-right | Have (`routine/[id]`) | opens as a sheet; "?" opens the exercise sheet above it |
| New folder → small dialog with one field | Have | native prompt / kit dialog |
| In-progress workout | Have | the docked session bar (M-020) replaces the in-progress card |

## 5. Session

| Strong | Status | Target |
|---|---|---|
| Sheet with grabber; header: rest-timer button · elapsed (when scrolled) · green "Finish" | Have (different chrome) | this header |
| Title + ⋯, date line, elapsed line | Have | this block at the top of the list |
| Exercise block: tinted name (opens exercise sheet), link button, ⋯ | Have | name opens the exercise sheet; link = superset |
| Columns: set · previous · weight · reps · ✓; rows as rounded cells; "+ Add a set" full-width button | Have | unchanged |
| Bodyweight exercises show "+kg" | Have/verify | verify the added-weight column label |
| Bottom of list: "Add exercises" (tinted), "Cancel workout" (destructive) | Move (menu) | both buttons at the bottom of the list |
| First start from a template: "Add default rest timers to this workout?" (add / don't ask again / cancel) | Add | one-time prompt, remembered in settings |
| Finish with unvalidated sets: dialog "complete unfinished sets / cancel workout / back" | Have | unchanged |
| Set-number popover (set type, goal indicator) | Have (type menu) | unchanged |
| Rest timer "simple" (in the header) or "inline" (under the set) | Add (PRSET has a banner) | setting `restTimerMode`; inline bar under the validated row |
| Warm-up calculator (adds warm-up sets from a formula) | Add | exercise ⋯ → "Add warm-up sets" |
| Live Activity for the rest timer | Have | unchanged |

## 6. Exercices

| Strong | Status | Target |
|---|---|---|
| Header: "New" left, title, ⋯ right (show archived) | Have (partly) | these three |
| Search field; two filter pills (body part, category); sort button | Have | unchanged |
| Alphabetical sections with an A–Z index on the right edge | Add | section headers + index (native section index on iOS when available) |
| Row: thumbnail, name, body part; right-aligned best set "100 kg (×10)" | Add (right value) | best set on the right |
| Tap → exercise card with a 4-segment control: About (animation, instructions) · History · Charts · Records | Have (page with 4 tabs) | opens as a sheet; native segmented control |
| Records tab: 1RM, max weight, max volume, "show records history", table reps → best performance → predicted | Have (verify the predicted column) | add the predicted column if missing |
| "Edit" top-right | Have | unchanged |

## 7. Réglages (one list in a sheet; sub-pages pushed inside it)

| Section | Strong row | Status | Target |
|---|---|---|---|
| — | Apple Watch | Skip | — |
| General | Notifications → unfinished-workout alert (none · 5 · 10 · 15 · 30 min · 1 h · 2 h), device settings link | Add | new setting + local notification; PRSET's reminders stay on this page |
| General | Apple Health → write workouts, write measurements, read measurements, active-calorie rate (none · low 150 · medium 200 · high 250 · very high 300 kcal/h) | Have (partly) | add the calorie-rate choice; Health Connect on Android |
| General | Siri shortcuts | Skip | — |
| General | Advanced → sound effects, keep screen awake, rest-timer Live Activity, count dumbbells twice, show routine-update prompt, start history from, show example templates, 1RM formula, volume: include weighted bodyweight / assisted | Add (most) | page "Avancé"; each switch backed by `src/domain` + tests |
| Appearance | Theme (automatic, light, dark, black, seasonal) | Have (system, light, dark) | keep PRSET's three |
| Appearance | App icon | Skip | — |
| Workout log | Rest timer → increment (5 · 10 · 30 s), respect silent switch, sound (list), mode (simple · inline), auto-start, default values per set type (work, warm-up, drop), "update rest timers for all templates" | Have (partly) | add increment, mode, per-type defaults, bulk update |
| Workout log | Warm-up calculator → formula presets (default, with empty bar, variant, custom), plate rounding (approximate · normal · strict · minimum) | Add | with M-019 |
| Workout log | Previous set → all workouts · same template only | Add | setting `previousSource` |
| Units & locale | Language, measurement weight unit, weight unit, distance unit, size unit, first day of week | Have | one row each, value on the right |
| Data | Sync → last sync, "Sync now", full re-sync | Have (Google Drive backup) | same three on the backup page |
| Data | Export workouts (include rest timers, include notes), export measurements (choose which) | Have (CSV/JSON) | add the options |
| Data | — | PRSET extra | import (Hevy / Strong CSV), Strava, plates inventory |
| Help | Help, rate the app, what's new, privacy policy, terms, privacy settings | Have (about, faq, licences) | add "what's new" from `CHANGELOG.md` |
| — | Log out, workouts count, version | Skip log out | counts + version footer; danger zone stays |
| Top-right of the sheet | "Store" | — | "Soutenir" |

## 8. Soutenir (replaces Store)

Strong's fifth tab is a full-screen upsell. PRSET's is the existing support screen (three one-time amounts,
nothing unlocked, Buy Me a Coffee link, thanks state), promoted to a tab. No feature anywhere checks whether
the user supported.

## 9. Not copied on purpose

Accounts and passwords · subscription and "PRO" locks · Apple Watch · Siri shortcuts · alternate app icons ·
seasonal themes · Strong's exercise illustrations and texts.
