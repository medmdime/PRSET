# Body — Mesures & photos de progression — screen specs

> Written wireframes in the style of `specs/13-maquettes-logger.md`: viewport 390 × 844, 4-pt grid,
> screen margins 16, sizes in pt taken from `src/theme/tokens.ts` (`space`, `radius`, `type`, `touch`).
> Legend: `░` translucent chrome (blur) · `▓` solid surface / primary button · `◉` primary action ·
> `═` hairline · `[ ]` button · `( )` toggle/segment · `…` truncation. Labels are the FRENCH strings
> with their i18n key in parentheses. Everything here is free (no Pro limits — ARCHITECTURE §7).
> Units: values are stored in kg / % / cm and displayed in the user's unit (`settings.weightUnit`,
> `settings.lengthUnit`) via `domain/calc.ts`. Measurements and photos are **always private**
> (spec 07.4): never in the journal, never in share images, never in Strava.

Screens: B1 Mesures (home) · B2 Saisie d'une mesure (sheet) · B3 Détail d'une mesure · B4 Objectif
(sheet) · B5 Photos de progression · B6 Ajouter une photo (sheet) · B7 Comparateur · B8 Rappel de
pesée (sheet, mounted from Réglages › Notifications).

---

## B1 · Mesures (home) · route `/body` · ticket T-060

**Purpose.** See at a glance the last value and trend of every body measurement, add one in two taps.
**Entry points.** Profil › raccourci « Mesures » (`profile.measures`); dashboard card « Poids corporel »
(`+` button opens B2 directly with kind = weight). **Exit.** ‹ back to Profil.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  app bar 56 — ‹ (IconButton 44)   Mesures (type.title)
┌─ CARTE POIDS ── Card lvl1, r16, p16 ──┐
│ POIDS (micro t3)              [ + ]   │  ← IconButton 44, top-right, opens B2 (kind=weight)
│ 78,4 kg (numLg t1)   ↗ +0,8 kg / 30 j │  ← delta caption: success if towards goal, t3 otherwise
│ ▁▂▃▃▄▅▄▅▆ sparkline 60 pt (Skia)      │  ← 30 last points, MA7 line, no axes
│ Objectif : 76 kg (caption t3)         │  ← only if settings.weightGoalKg
└───────────────────────────────────────┘  tap on the card body → B3 (kind=weight)
   AUTRES MESURES (micro t3, mt 24)
┌─────────────┐ ┌─────────────┐ 2 columns, gap 12
│ Tour de     │ │ Masse       │  tile = Card lvl1, h 88, p 12
│ taille      │ │ grasse      │  ← label bodySm t2 (2 lines max)
│ 82 cm ↘     │ │ 15,2 % →    │  ← value num t1 + trend glyph (↗ ↘ →) caption
└─────────────┘ └─────────────┘  tap → B3 for that kind ; empty tile shows « — » + « Ajouter »
   … 14 tiles in the order of MEASUREMENT_KINDS minus weight …
┌───────────────────────────────────────┐
│ 📸 Photos de progression    12 ›      │  ← row 56, count caption t3, chevron → B5
└───────────────────────────────────────┘
   ⏰ Rappel de pesée  ·  Lun · Jeu 08:00 › ← row 56 → B8 (or « Désactivé »)
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | ‹ IconButton 44 | a11y `common.back` | `router.back()` | — |
| App bar | title | Mesures (`body.title`) | — | — |
| Weight card | `+` IconButton 44 | a11y `body.addWeight` | opens B2 with `kind='weight'`, value field focused | — |
| Weight card | value `numLg` | `{{value}} {{unit}}` | tap card → B3 weight | no data → « — » + caption `body.noWeightYet` |
| Weight card | delta caption | `body.delta30` « {{delta}} / 30 j » | sign shown (`+0,8` / `−1,2`), arrow ↗ ↘ → | fewer than 2 points in 30 d → hidden |
| Weight card | sparkline | — | `LineChart` mini (T-052) 30 d, MA7 stroke `t1`, raw points `t4` at 40 % | < 3 points → hidden |
| Weight card | goal caption | `body.goalLine` « Objectif : {{value}} » | tap → B4 | hidden if no goal |
| Grid | tile × 14 | `body.kinds.<kind>` | tap → B3 for the kind | empty: value « — », caption `body.tileEmpty` « Ajouter » ; trend glyph from last 2 values (`body.trendUp/Down/Flat` a11y) |
| Rows | Photos de progression | `body.photosRow` + count `body.photosCount_one/_other` | → B5 | count 0 → « Aucune » |
| Rows | Rappel de pesée | `body.reminderRow` + value `body.reminderValue` « {{days}} {{time}} » / `body.reminderOff` | → B8 | — |

**States.** No measurement at all: weight card in empty state (`body.emptyTitle` « Suis ton poids et tes mensurations », CTA `body.emptyCta` « Ajouter ma première pesée » → B2); tiles all « — ». Loading: skeleton card + 4 skeleton tiles. Offline: unchanged. Health source of truth = Health (settings) → caption under the weight card `body.healthSource` « Synchronisé avec Apple Santé » (V1.1).
**Accessibility.** Tile a11y label = « {{kind}}, {{value}}, tendance {{trend}} ». Font scale 1.3: tiles grow to 104, grid stays 2 columns.
**Spec refs.** `specs/07-mesures-photos.md` §7.1, §7.5; `specs/06-profil-statistiques.md` §6.3 (8).

---

## B2 · Saisie d'une mesure · Sheet (modal, scrim) · ticket T-060

**Purpose.** Enter one value with the right unit in under 5 seconds.
**Entry points.** B1 `+`, B1 tiles (empty), B3 `+`, dashboard weight card `+`. **Exit.** Enregistrer → dismiss + toast; swipe down / Annuler.

```
┌──────────────── Sheet lvl2, r24 top, handle 36×4 ────────────────┐
│  Annuler                 Poids                  Enregistrer ◉    │  toolbar 44 — ghost sm / title hSm / primary sm
│   ┌────────────────────────┐                                     │
│   │        78,4            │ kg    ← Field num 48 h 56, unit caption right, decimal keyboard
│   └────────────────────────┘
│   ( Aujourd'hui, 2 sept. ▾ )       ← date row 44 → native date picker (max today)
│   Note (optionnel) ……………………         ← Field body, 1 line, 80 chars
│   [ 📷 Ajouter une photo ]          ← ghost md, 44 ; thumbnail 56 replaces it when set, ✕ to remove
└──────────────────────────────────────────────────────────────────┘
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Toolbar | ghost sm | Annuler (`common.cancel`) | dismiss, discard | — |
| Toolbar | title | `body.kinds.<kind>` | — | — |
| Toolbar | primary sm | Enregistrer (`common.save`) | `addMeasurement` (or `updateMeasurement` in edit mode) → dismiss → toast `body.saved` « Mesure enregistrée » ; weight → also links today's progress photo `weightKg` | disabled while value empty/invalid |
| Body | value Field | placeholder = last value in unit | numeric, decimal comma accepted, converted to kg/cm on save; `%` for bodyfat (0–70) | invalid → field border `fail`, caption `errors.invalidNumber` |
| Body | unit caption | `units.kg`/`units.lb`/`units.cm`/`units.in`/`%` | — | — |
| Body | date row | `body.entry.today` « Aujourd'hui, {{date}} » / formatted date | opens native date-time picker (`@react-native-community/datetimepicker`), max = now | — |
| Body | note Field | `body.entry.notePlaceholder` « Note (optionnel) » | 80 chars | — |
| Body | photo ghost | `body.entry.addPhoto` « Ajouter une photo » | `expo-image-picker` (camera/gallery choice via `ActionSheet`: `common.camera`, `common.gallery`) | thumbnail state with ✕ `common.remove` |
| Edit mode | destructive ghost (bottom) | Supprimer (`common.delete`) | `ConfirmDialog` `body.entry.deleteConfirm` → `deleteMeasurement` | only when editing |

**States.** Keyboard open: sheet snaps to keyboard (`keyboardBehavior="interactive"`). Save offline: works (local).
**Accessibility.** Field label « Valeur en kilogrammes ». Haptic light on save.
**Spec refs.** `specs/07-mesures-photos.md` §7.2.

---

## B3 · Détail d'une mesure · route `/body/[kind]` · ticket T-060

**Purpose.** Read the trend over time, set a goal, browse and correct the history.
**Entry points.** B1 card/tile; dashboard weight card. **Exit.** ‹ back to B1.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  app bar 56 — ‹   Poids (type.title)                [ + ] 44 → B2
   ( 8S | 3M | 6M | 1A | Tout )       SegmentedControl 36 (periods.*)
┌─ Card lvl1 ───────────────────────────┐
│ 78,4 kg (numLg)   ↘ −1,6 kg (caption) │  ← current + delta over the period
│                                       │
│   ╭──╮      ╭───╮                     │  LineChart 220 h (T-052): raw points t4 40 %,
│  ╭╯  ╰──╮╭─╯   ╰╮   ┈┈┈┈ objectif    │  MA7 solid t1 2.5 pt, goal dashed t3, grid 4 lines,
│ ╭╯      ╰╯      ╰                     │  long-press cursor 1:1 + tooltip (value + date)
│ 1 juil.        août        2 sept.    │
└───────────────────────────────────────┘
   Objectif : 76 kg  ·  −2,4 kg restants   [ Modifier ]  ← row 44 → B4 ; or [ Définir un objectif ]
   HISTORIQUE (micro t3)
   ═══════════════════════════════════════
   2 sept.      78,4 kg    −0,3    📷    ← row 56 : date caption · value num · delta caption (success if towards goal) · thumb 32
   28 août      78,7 kg    +0,2   « après vacances »
   …  swipe left = Supprimer (fail bg, trash) → toast Annuler 5 s ; tap = B2 edit mode
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | `+` 44 | a11y `body.addMeasurement` | B2 with this kind | — |
| Period | Segmented | 8S · 3M · 6M · 1A · Tout (`periods.*`) | re-queries `listMeasurements(kind, {since})`; curve morphs | all free |
| Card | current value | `{{value}} {{unit}}` | — | — |
| Card | delta | `body.detail.deltaPeriod` « {{delta}} sur la période » | — | 1 point → hidden |
| Card | chart | — | weight: MA7 + raw; others: plain line | < 2 points → `EmptyState` `body.detail.emptyTitle` « Pas encore de tendance », `body.detail.emptyBody` « Ajoute deux mesures pour voir la courbe » |
| Goal row | text + button | `body.goal.current` « Objectif : {{value}} » · `body.goal.remaining` « {{delta}} restants » · `body.goal.edit` « Modifier » / `body.goal.set` « Définir un objectif » | → B4 | reached → `body.goal.reached` « Objectif atteint 🎉 » (success tone) |
| History | row | date `caption`, value `num`, delta `caption`, note `bodySm t3` 1 line, photo thumb 32 r8 | tap → B2 (edit) ; swipe-left → `deleteMeasurement` + toast `body.detail.deleted` « Mesure supprimée » with `common.undo` (5 s, `restore`) | — |

**States.** Empty history: EmptyState + CTA `body.emptyCtaKind` « Ajouter une mesure ». Loading: skeleton chart.
**Accessibility.** Chart a11y summary « {{count}} mesures, de {{min}} à {{max}} ». Row a11y « {{date}}, {{value}}, {{delta}} ».
**Spec refs.** `specs/07-mesures-photos.md` §7.3; `specs/11-design-system.md` §11.9.

---

## B4 · Objectif · Sheet (modal, small) · ticket T-060

```
┌──────── Sheet lvl2, snap 40 % ────────┐
│  Annuler        Objectif        OK ◉  │
│   ┌──────────┐                        │
│   │   76,0   │ kg   ← Field num 56    │
│   └──────────┘                        │
│   Ligne pointillée sur ta courbe.     │ ← caption t3 (body.goal.hint)
│   [ Retirer l'objectif ]              │ ← destructive ghost, only if a goal exists
└───────────────────────────────────────┘
```

| Zone | Element | Label FR (key) | Behaviour |
|---|---|---|---|
| Toolbar | title | Objectif (`body.goal.title`) | — |
| Toolbar | OK primary sm | OK (`common.ok`) | weight → `settings.weightGoalKg`; other kinds → `settings.measurementGoals[kind]` (T-054/T-060 add it) ; toast `body.goal.saved` |
| Body | hint | `body.goal.hint` | — |
| Body | destructive ghost | `body.goal.remove` « Retirer l'objectif » | clears goal, dismiss |

---

## B5 · Photos de progression · route `/body/photos` · ticket T-061

**Purpose.** A private, chronological gallery to compare poses over time.
**Entry points.** B1 row. **Exit.** ‹ back.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  app bar 56 — ‹  Photos de progression   [ Comparer ] sm ghost (→ selection mode)
   ( Toutes | Face | Profil | Dos )   SegmentedControl 36 (photos.filter.*)
   SEPTEMBRE 2026 (micro t3)
   ┌────┐ ┌────┐ ┌────┐   3 columns, square, gap 4, r8
   │ 📷 │ │    │ │    │   overlay bottom-left: « 2 sept. » caption + « 78,4 kg » caption (t1 on scrim 40 %)
   │    │ │    │ │    │   overlay top-right: pose chip 20 (F / P / D)
   └────┘ └────┘ └────┘
   AOÛT 2026
   …
                                             ◉ FAB 56 « + » bottom-right, 16 above tab bar → B6
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | Comparer ghost sm | `photos.compare` | enters selection mode: checkmarks on tiles, header becomes « Choisis 2 photos » (`photos.pickTwo`), button becomes `photos.compareNow` « Comparer (2) » enabled at exactly 2 → B7 | `photos.cancelSelection` cancels |
| Filter | Segmented | Toutes · Face · Profil · Dos (`photos.filter.all`, `photos.poses.front/side/back`) | filters grid | — |
| Grid | tile | overlays: date `caption`, weight `caption` (`weightKg` if any), pose chip | tap → full-screen viewer (`photos.viewer`: swipe between photos, ✕, ⋯ menu: `photos.changePose`, `photos.changeDate`, `common.delete` with `ConfirmDialog` `photos.deleteConfirm`) | long-press = enter selection mode with this photo selected |
| FAB | `+` 56 | a11y `photos.add` | → B6 | — |

**States.** Empty: EmptyState `photos.emptyTitle` « Ta première photo de progression », `photos.emptyBody` « Même pose, même lumière, une fois par mois. Elles restent privées. », CTA `photos.add`. Loading: skeleton tiles.
**Privacy caption** under the app bar on first open: `photos.privateNote` « Toujours privées : jamais dans le journal ni dans les partages. »
**Accessibility.** Tile label « Photo du {{date}}, {{pose}}, {{weight}} ».
**Spec refs.** `specs/07-mesures-photos.md` §7.4.

---

## B6 · Ajouter une photo · Sheet (modal) · ticket T-061

```
┌──────────────── Sheet lvl2 ────────────────┐
│  Annuler        Nouvelle photo   Ajouter ◉ │
│  [ 📷 Prendre une photo ]  [ 🖼 Galerie ]  │ ← 2 secondary md buttons, 44, side by side
│  ┌──────────────────────┐                   │ ← preview 3:4, r12 after pick (✕ to change)
│  ( Face | Profil | Dos )                    │ ← Segmented 36 (photos.poses.*), default = last used
│  ( Aujourd'hui, 2 sept. ▾ )                 │ ← date row 44 (EXIF date pre-filled when available)
│  Poids du jour : 78,4 kg (caption t3)       │ ← auto from weightOnDay ; « — » + link « Ajouter » → B2
└─────────────────────────────────────────────┘
```

| Zone | Element | Label FR (key) | Behaviour |
|---|---|---|---|
| Toolbar | Ajouter primary sm | `photos.addConfirm` « Ajouter » | copies file to documents dir, `addProgressPhoto({uri, takenAt, pose})`, toast `photos.added` | disabled until a picture is picked |
| Pickers | camera / gallery | `common.camera` « Prendre une photo », `common.gallery` « Galerie » | `expo-image-picker` (permission explanation first, see 09 § P2) |
| Pose | Segmented | `photos.poses.front/side/back` | sets pose |
| Date | row | `body.entry.today` | native picker |
| Weight | caption | `photos.weightOfDay` « Poids du jour : {{value}} » / `photos.noWeight` « Pas de pesée ce jour-là » + `body.emptyCtaKind` link | — |

---

## B7 · Comparateur · route `/body/compare?a=&b=` · ticket T-061

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  app bar 56 — ✕   Comparer   [ Exporter ] sm ghost
┌───────────────────────────────────────┐
│ 2 juin · 82,1 kg     │  2 sept. · 78,4 kg │ ← captions over each half (t1 on scrim)
│                      ┃                    │  ← vertical divider 2 pt t1 with a 32-pt round handle,
│      photo A         ┃     photo B        │     draggable 1:1 (Pan), clip by the divider ; both
│                      ┃                    │     photos 3:4, same height (fit), spring('ui') on release
└───────────────────────────────────────┘
   Δ −3,7 kg · 92 jours (caption t3, centred)       ← photos.compareDelta
   ( Filigrane PRSET ) toggle row 44              ← photos.watermark, default off
```

| Zone | Element | Label FR (key) | Behaviour |
|---|---|---|---|
| App bar | ✕ | `common.close` | back to B5 (selection cleared) |
| App bar | Exporter ghost sm | `photos.export` | renders the two halves side by side (react-native-view-shot) at 1080×1350, optional watermark bottom-right « PRSET » wordmark 40 %, then share sheet (`expo-sharing`) ; toast `photos.exported` |
| Body | divider handle | a11y `photos.slider` « Curseur de comparaison » (adjustable) | drag left/right, rubber-band at edges |
| Body | swap ghost sm (below) | `photos.swap` « Inverser » | swaps A/B |
| Body | watermark toggle | `photos.watermark` « Filigrane PRSET » | persists in `settings.photoWatermark` (T-061 adds) |

**States.** Different poses selected → caption warning `photos.poseMismatch` « Poses différentes : la comparaison sera moins fiable » (t3), still allowed.
**Spec refs.** `specs/07-mesures-photos.md` §7.4 (comparateur, export manuel).

---

## B8 · Rappel de pesée · Sheet · ticket T-062 (also mounted from Réglages › Notifications)

```
┌──────────────── Sheet lvl2 ────────────────┐
│  Annuler      Rappel de pesée    Enregistrer ◉ │
│  ( Activer )                       toggle    │ ← settings.notificationsPage.weighIn
│  L  M  M  J  V  S  D                         │ ← 7 round toggles 40, selected = primary bg/ink text (weekdays.short.*)
│  08 : 00 ▾                                   │ ← time row 44 → native time picker
│  « C'est l'heure de la pesée 📏 » (caption)  │ ← preview of the notification text (permissions.weighInPreview)
└──────────────────────────────────────────────┘
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| toggle | `body.reminder.enable` « Activer le rappel » | off → cancels scheduled notifications |
| day toggles | `weekdays.short.mon…sun` (a11y `weekdays.long.*`) | at least one day required when enabled (caption `body.reminder.pickDay`) |
| time row | `body.reminder.time` « Heure » | native time picker, 5-min steps |
| save | `common.save` | `settings.notifWeighIn = {days, hour, minute}` + `scheduleWeekly` (T-005) ; if permission not granted → permission explanation (09 § P1) first |

**Spec refs.** `specs/07-mesures-photos.md` §7.5; `specs/09-reglages.md` › Notifications.
