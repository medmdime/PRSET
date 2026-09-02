# Routines — screen specs

> Written wireframes in the style of `specs/13-maquettes-logger.md`: viewport 390 × 844, 4-pt grid,
> screen margins 16, sizes in pt taken from `src/theme/tokens.ts` (`space`, `radius`, `type`, `touch`).
> Legend: `░` translucent chrome (blur) · `▓` solid surface / primary button · `◉` primary action ·
> `═` hairline · `[ ]` button · `( )` toggle/segment · `…` truncation. Labels are the FRENCH strings
> with their i18n key in parentheses, e.g. `Démarrer (workout.start)`.
>
> Shared rules for this area: no routine/folder limits (everything is free, ARCHITECTURE §7).
> Routine cards, folder rows and target rows are `Card`s (`c.s1`, hairline `c.line`, radius 16,
> padding 16, gap 12). Exercise names come from `resolveExercise()` in the user's locale.
> Relative dates ("il y a 3 j") use date-fns `formatDistanceToNowStrict` with the `fr` locale.

---

## Routines tab · route `/(tabs)/routines` · ticket T-030

**Purpose.** See every routine and folder, start one in one tap, create/organise routines.
**Entry points.** Tab bar item 2 "Routines"; hub Séance "Mes routines" section header. **Exit.** Other tab;
tapping a card pushes the detail; tapping Démarrer opens the logger.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  ← app bar 56, translucent
  Routines (type.title)     [📁] [＋]  ← two IconButtons 44, right-aligned, gap 8

┌─────────────────────────────────┐
│ 🔎 Explorer les programmes    › │  ← row h 56, Card, chevron right (c.t3)
└─────────────────────────────────┘

  MES ROUTINES                       ← micro caps c.t3, margin-top 24
┌─────────────────────────────────┐
│ ▸ PPL                4 routines │  ← folder row h 48: chevron (spring 1.0/0.3) · name headline · count caption
│═════════════════════════════════│
│   ┌───────────────────────────┐ │  ← nested cards indented 12 when expanded
│   │ Push A          (headline)│ │
│   │ Développé couché · Dips…  │ │  ← caption c.t3, 2 lines max, ellipsis
│   │ il y a 3 j   [Démarrer] ⋯ │ │  ← caption left · Button secondary sm 36 · IconButton 44
│   └───────────────────────────┘ │
└─────────────────────────────────┘
┌─────────────────────────────────┐
│ Legs                            │  ← routine without folder, same card
│ Squat · Presse à cuisses · SDT… │
│ il y a 8 j        [Démarrer] ⋯  │
└─────────────────────────────────┘
        (bottom padding = inset + 120 for tab bar + minimised banner)
░░░░░░░░░ TAB BAR ░░░░░░░░░
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | Title | Routines (routines.title) | — | — |
| App bar | IconButton folder 44 | a11y Nouveau dossier (routines.newFolder) | opens Folder sheet in create mode | — |
| App bar | IconButton plus 44 | a11y Nouvelle routine (routines.new) | `router.push('/routine/edit')` | — |
| Body | Row card h 56 | Explorer les programmes (routines.explore) | `router.push('/routine/programs')` | always visible, even with 0 routines |
| Body | Section label | Mes routines (workout.myRoutines) | — | hidden when 0 routines and 0 folders |
| Folder | Row h 48 (`@rn-primitives/collapsible`) | `{{name}}` + `{{count}} routines` (routines.folders.count) | tap = expand/collapse, content expands from displayed height (interruptible); long-press 300 ms → `Menu` (rename / delete) | expanded state persisted in MMKV `routines.expandedFolders` |
| Folder | Context menu items | Renommer (routines.folders.rename) · Supprimer le dossier (routines.folders.delete) | see Folder sheets | — |
| Card | Title | routine title (data) | tap card body → `/routine/[id]` | archived routines are not listed (see Réglages › Données later) |
| Card | Preview | exercise names joined by " · " (data) | — | empty routine → "Aucun exercice" (routines.card.noExercises) |
| Card | Meta caption | `il y a {{time}}` (routines.card.lastUsed) / Jamais utilisée (routines.card.neverUsed) | — | — |
| Card | Button secondary sm 36 | Démarrer (workout.start) | `startFromRoutine(tree)` → `/logger`; if a workout is already active → ConfirmDialog (workout.activeExists title/body, buttons workout.resume / common.cancel) | — |
| Card | IconButton ⋯ 44 (`@rn-primitives/dropdown-menu`) | a11y Options (common.options) | opens the card menu anchored to the button | — |
| Card menu | Item | Modifier (common.edit) | `/routine/edit?id=` | — |
| Card menu | Item | Dupliquer (routines.menu.duplicate) | `duplicateRoutine` → toast "Routine dupliquée" (routines.toast.duplicated) | — |
| Card menu | Item | Partager (routines.menu.share) | export `.prset-routine.json` via share sheet (T-034) | — |
| Card menu | Item | Déplacer vers un dossier (routines.menu.move) | opens Move-to-folder sheet | — |
| Card menu | Item | Archiver (routines.menu.archive) | `archiveRoutine` + toast with Annuler (routines.toast.archived / common.undo) | — |
| Card menu | Item destructive | Supprimer (common.delete) | ConfirmDialog (routines.confirmDelete.title/body) → `deleteRoutine` | red text, icon trash |
| Body | Drag handle (long-press card 300 ms, hysteresis 10 pt) | — | reorder within the same container (folder or root), `spring('reorder')`; folders reorder among themselves | haptic rigid on lift |

**States.** Empty (0 routines, 0 folders): `EmptyState` illustration bar + title "Crée ta première routine"
(routines.empty.title) + body "Une routine, c'est ta séance prête à démarrer." (routines.empty.body) +
primary CTA "Nouvelle routine" (routines.new) + ghost "Explorer les programmes" (routines.explore).
Loading: 3 skeleton cards. Offline: no change.
**Accessibility.** Cards are `accessibilityRole="button"` with label "Routine {{title}}, {{count}} exercices";
Démarrer and ⋯ are separate focusable targets. Folder row announces expanded/collapsed.
**Spec refs.** `specs/04-routines-programmes.md` §4.1, `specs/13-maquettes-logger.md` §13.1 (card + folder anatomy), board "3.1 Hub Séance".

---

## Folder sheets (create · rename · delete) · component `FolderSheet` · ticket T-030

**Purpose.** Name a folder in one field. **Entry.** App bar 📁, folder context menu. **Exit.** Enregistrer / Annuler / swipe down.

```
┌───────── Sheet (detached, snap 'auto') ─────────┐
│  ▬▬ (handle 36×4)                                │
│  Nouveau dossier (type.hSm)                      │
│  ┌──────────────────────────────────────────┐    │
│  │ Nom du dossier                           │    │  ← Field h 48, autofocus
│  └──────────────────────────────────────────┘    │
│  [  Créer le dossier  ]  (primary lg 56)         │
│  Annuler (ghost md 44)                           │
└──────────────────────────────────────────────────┘
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Header | Title | Nouveau dossier (routines.folders.createTitle) / Renommer le dossier (routines.folders.renameTitle) | — | — |
| Body | Field | placeholder Nom du dossier (routines.folders.namePlaceholder) | max 40 chars | error caption "Ce nom est vide" (routines.folders.errorEmpty) |
| Footer | Button primary lg | Créer le dossier (routines.folders.create) / Enregistrer (common.save) | `createFolder` / `renameFolder`, dismiss, toast (routines.toast.folderCreated) | disabled while empty |
| Footer | Button ghost | Annuler (common.cancel) | dismiss | — |
| Delete | ConfirmDialog | Supprimer « {{name}} » ? (routines.folders.deleteTitle) · body "Les routines qu'il contient sont conservées et remontent à la racine." (routines.folders.deleteBody) · confirm Supprimer (common.delete) | `deleteFolder` | destructive |

**Spec refs.** `specs/04-routines-programmes.md` §4.1.

---

## Move-to-folder sheet · component `MoveRoutineSheet` · ticket T-030

```
┌───────── Sheet ('50%') ─────────┐
│  ▬▬                             │
│  Déplacer vers… (type.hSm)      │
│  ( • ) Aucun dossier            │  ← radio rows h 48 (@rn-primitives/radio-group)
│  (   ) PPL                      │
│  (   ) Force                    │
│  ＋ Nouveau dossier             │  ← ghost row h 48 → Folder sheet, then selects it
└─────────────────────────────────┘
```

| Zone | Element | Label FR (key) | Behaviour |
|---|---|---|---|
| Header | Title | Déplacer vers… (routines.menu.moveTitle) | — |
| Body | Radio row | Aucun dossier (routines.folders.none) / folder name | `moveRoutine(id, folderId)` immediately, dismiss, haptic selection |
| Body | Ghost row | Nouveau dossier (routines.newFolder) | opens Folder sheet; on create → move there |

---

## Routine editor · route `/routine/edit` (`?id=` to edit) · ticket T-031

**Purpose.** Compose a routine: exercises, target sets, rest, supersets, notes.
**Entry points.** App bar ＋, card menu Modifier, detail "Modifier", program copy (opens the copy).
**Exit.** Enregistrer (saves + back), Annuler / back gesture (guard if dirty).

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  ← app bar 56
  Annuler          Nouvelle routine     [Enregistrer]   ← ghost sm · title · Button success sm 36
┌─────────────────────────────────┐
│ Titre de la routine             │  ← Field h 48, type.hSm, required
└─────────────────────────────────┘
┌─────────────────────────────────┐
│ Note (optionnelle)              │  ← Field multiline, 2–4 lines
└─────────────────────────────────┘

┌── BLOC EXERCICE ───────────────┐
│ [vign] Développé couché      ⋯ │  ← 40-pt thumbnail · headline · IconButton 44 (menu)
│ ═══════════════════════════════│
│ SÉRIE   TYPE      CIBLE        │  ← micro caps c.t3 ; grid 40 | 64 | rest
│  W      Échauff.  10 reps      │  ← row h 48, tap row → Target sheet
│  1      Normale   8–12 · 80 kg │
│  2      Normale   8–12 · 80 kg │
│  + Ajouter une série           │  ← ghost row h 44 (duplicates last target)
│ Repos : 2:00 ▾                 │  ← caption row, tap → rest popover
└────────────────────────────────┘
┃  (superset bar 4 pt, colour SUPERSET[group])
┌── BLOC EXERCICE 2 ─────────────┐ …

  [ ＋ Ajouter un exercice ]        ← Button secondary md 44, full width
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | Button ghost sm | Annuler (common.cancel) | if dirty → ConfirmDialog "Abandonner les modifications ?" (routines.editor.discardTitle / discardBody / discard) else back | — |
| App bar | Title | Nouvelle routine (routines.editor.newTitle) / Modifier la routine (routines.editor.editTitle) | — | — |
| App bar | Button success sm 36 | Enregistrer (common.save) | validate title → `createRoutine`/`updateRoutine` + `setRoutineExercises` → back → toast Routine enregistrée (routines.toast.saved) | disabled when title empty or 0 exercises; error caption (routines.editor.errorTitle) |
| Body | Field | Titre de la routine (routines.editor.titlePlaceholder) | max 60 chars | — |
| Body | Field multiline | Note (optionnelle) (routines.editor.notePlaceholder) | max 500 | — |
| Block | Thumbnail + name | exercise name (data) | tap name → exercise page in a sheet (T-041, `presentation: 'modal'`) | custom → "Perso" badge (exercises.custom) |
| Block | IconButton ⋯ → Menu | Remplacer (workout.menu.replace) · Supprimer (common.delete) · Superset (routines.editor.superset) / Rompre le superset (routines.editor.breakSuperset) · Note (routines.editor.exerciseNote) · Timer de repos (routines.editor.rest) · Réorganiser (workout.menu.reorder) | replace opens picker in single-select; delete removes block (toast + undo); superset selects next block to link; note opens inline Field; rest opens popover; reorder enters drag mode | — |
| Block | Column header | SÉRIE (workout.columns.set) · TYPE (routines.editor.colType) · CIBLE (routines.editor.colTarget) | — | — |
| Block | Target row h 48 | type letter pill (setTypes.short.*) + type label (setTypes.*) + target text | tap → Target sheet; swipe left → delete row (toast + undo) | target text formats: "8" · "8–12" · "1:30" · "5 km" ; "+ 80 kg" ; "RPE 8" |
| Block | Ghost row | Ajouter une série (workout.addSet) | duplicates previous target, N type | — |
| Block | Caption row | Repos : {{time}} (routines.editor.restValue) / Repos : par défaut (routines.editor.restDefault) | tap → rest popover (wheel 0:30→5:00 step 15 s, "Par défaut" option) | — |
| Body | Button secondary md | Ajouter un exercice (workout.addExercise) | `/exercise/picker?mode=routine` multi-select → appends blocks with 3 default N sets 8–12 | — |
| Superset | Vertical bar 4 pt | — | colour `SUPERSET[group % 6]`; group moves as one when reordering | — |

**Target sheet** (`TargetSheet`, detached, per row):

```
│  Série 2 — cible (type.hSm)
│  ( Reps | Fourchette | Durée | Distance )   ← SegmentedControl 36 (routines.targets.kind.*)
│  Reps:        [ − ] [  8 ] [ + ]           ← Stepper 44 ; fourchette = two steppers "de / à"
│  Poids cible: [ − ] [ 80 ] [ + ] kg        ← optional, unit = settings.weightUnit
│  RPE cible:   6 · 6,5 · … · 10             ← Chips row, optional, deselect to clear
│  Type: ( W | N | F | D )                   ← SegmentedControl with setTypes.short.*
│  [ Valider ]  (primary lg)
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Title | Série {{n}} — cible (routines.targets.title) | — |
| Segment | Reps (routines.targets.kind.reps) · Fourchette (routines.targets.kind.range) · Durée (routines.targets.kind.duration) · Distance (routines.targets.kind.distance) | switches the stepper set; kinds allowed depend on `measureType` (duration → only Durée; cardio → Durée + Distance) |
| Steppers | Reps (routines.targets.reps) · de (routines.targets.from) · à (routines.targets.to) · Poids cible (routines.targets.weight) · Durée (routines.targets.duration) · Distance (routines.targets.distance) | write targetRepsMin/Max, targetWeightKg (converted to kg), targetDurationS, targetDistanceM |
| Chips | RPE cible (routines.targets.rpe) | targetRpe 6→10 step 0.5 |
| Segment | Type de série (workout.setTypeSheetTitle) | setType |
| Button | Valider (common.validate) | closes sheet |

**States.** New routine: one empty state inside the exercise list "Ajoute ton premier exercice"
(routines.editor.emptyExercises). Unsaved guard on hardware back (`beforeRemove`). Offline: no change.
**Accessibility.** Target rows: "Série 2, normale, 8 à 12 reps, 80 kilos" (routines.targets.a11y).
Steppers are ±1 (reps), ±increment (weight), ±15 s, ±0,5 km. Font scale 1.3 → rows 56.
**Spec refs.** `specs/04-routines-programmes.md` §4.2, §4.6; `specs/03-seance-logger.md` §3.3 (menu items); board "3.3".

---

## Routine detail · route `/routine/[id]` · ticket T-032

**Purpose.** Read a routine before starting it. **Entry.** Card body tap, deep link `prset://routine/{id}`. **Exit.** ‹ back, Démarrer.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
  ‹                                ⋯
  Push A (type.h 24)
  Pectoraux · Épaules · Triceps      ← caption c.t3 (primary muscles, deduplicated)
  ≈ 58 min · 18 séries · 5 exercices ← caption (routines.detail.summary)
  [ silhouette front/back 120 pt ]   ← Silhouette component, primary/secondary from exercises
  Note de routine…                   ← body c.t2 (if any)

┌─────────────────────────────────┐
│ [vign] Développé couché         │  ← headline
│   W 10 · 1: 8–12 @ 80 · 2: 8–12 │  ← caption c.t2, one line per set, "Repos 2:00" at the end
└─────────────────────────────────┘
… one card per exercise, superset bar between linked cards

▓▓▓▓▓▓ Démarrer la séance ▓▓▓▓▓▓   ← sticky footer, Button primary lg 56, above tab bar
```

| Zone | Element | Label FR (key) | Behaviour |
|---|---|---|---|
| App bar | IconButton back | a11y Retour (common.back) | back |
| App bar | IconButton ⋯ → Menu | same items as the card menu (Modifier · Dupliquer · Partager · Déplacer · Archiver · Supprimer) | as in the tab |
| Header | Summary caption | `≈ {{minutes}} min · {{sets}} séries · {{exercises}} exercices` (routines.detail.summary) | duration = `estimateRoutineDurationS` |
| Body | Exercise card | name + targets line (routines.detail.setLine: `{{n}}: {{target}}`) + Repos {{time}} (routines.detail.rest) | tap → exercise page |
| Footer | Button primary lg | Démarrer la séance (routines.detail.start) | `startFromRoutine` → `/logger` (same active-workout guard as the tab) |

**States.** Empty routine: card "Aucun exercice — Modifier" (routines.card.noExercises / common.edit). Not found (deleted): EmptyState "Routine introuvable" (routines.detail.notFound) + back.
**Spec refs.** `specs/04-routines-programmes.md` §4.3.

---

## Programs grid · route `/routine/programs` · ticket T-033

**Purpose.** Browse bundled program templates, filtered by goal / level / equipment.
**Entry.** "Explorer les programmes" row; onboarding end screen. **Exit.** ‹ back.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
  ‹  Programmes (type.title)
  [Objectif ▾] [Niveau ▾] [Matériel ▾]   ← 3 Chips h 32 opening filter sheets; active = filled
  Suggéré pour toi                       ← micro caps (only when onboarding answers exist)
┌──────────────┐ ┌──────────────┐
│ Push Pull    │ │ Full Body    │        ← 2-column grid, Card, gap 12, min h 140
│ Legs         │ │ Débutant     │
│ 6 j · Interm.│ │ 3 j · Début. │        ← caption
│ 🏋 Barre     │ │ 🏋 Haltères  │
└──────────────┘ └──────────────┘
  Tous les programmes                    ← micro caps, rest of the grid
```

| Zone | Element | Label FR (key) | Behaviour |
|---|---|---|---|
| Filters | Chip | Objectif (routines.programs.filterGoal) · Niveau (routines.programs.filterLevel) · Matériel (routines.programs.filterEquipment) | opens a Sheet with toggle-group chips (goals: profile.goals.*, levels: profile.experience.*, equipment: equipment.*) + "Effacer" (common.clear) |
| Sections | Label | Suggéré pour toi (routines.programs.suggested) · Tous les programmes (routines.programs.all) | suggested = `suggestPrograms(settings)` |
| Grid | Card | program name (programs.json, locale) + `{{days}} j · {{level}}` (routines.programs.meta) + equipment line | tap → `/routine/program/[id]` |

**States.** No result for filters: EmptyState "Aucun programme avec ces filtres" (routines.programs.emptyFiltered) + "Effacer les filtres" (routines.programs.clearFilters).
**Spec refs.** `specs/04-routines-programmes.md` §4.4.

---

## Program page · route `/routine/program/[id]` · ticket T-033

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
  ‹
  Push Pull Legs (type.h)
  Intermédiaire · 6 j / semaine · ≈ 60 min   ← caption (routines.programs.pageMeta)
  Matériel : Barre, Haltères, Poulie          ← caption (routines.programs.equipmentLine)
  Description… (body c.t2, 3–6 lines)

  SÉANCES                                     ← micro caps
┌─────────────────────────────────┐
│ ▸ Push A            6 exercices │  ← collapsible row h 48 → exercise list with targets (read-only)
└─────────────────────────────────┘
… one per routine of the program

▓▓▓ Enregistrer dans mes routines ▓▓▓        ← sticky footer primary lg 56
```

| Zone | Element | Label FR (key) | Behaviour |
|---|---|---|---|
| Header | Meta | `{{level}} · {{days}} j / semaine · ≈ {{minutes}} min` (routines.programs.pageMeta) | — |
| Body | Session row | `{{title}}` + `{{count}} exercices` (routines.programs.exerciseCount) | collapsible |
| Footer | Button primary lg | Enregistrer dans mes routines (routines.programs.save) | creates folder named after the program + one routine per day; toast "Programme ajouté à tes routines" (routines.toast.programSaved) with action "Voir" (common.view) → Routines tab with folder expanded |
| Footer (already saved) | Button secondary | Ajouter à nouveau (routines.programs.saveAgain) | same, folder name suffixed " (2)" |

**Spec refs.** `specs/04-routines-programmes.md` §4.4.

---

## Share / import routine sheet · component `RoutineImportSheet` · ticket T-034

**Purpose.** Receive a `.prset-routine.json` (file open or `prset://routine/import`) and copy it.

```
┌───────── Sheet ('60%') ─────────┐
│  ▬▬                             │
│  Ajouter à mes routines (hSm)   │
│  Push A — partagée par Thomas   │  ← caption (routines.share.sharedBy, name optional)
│  6 exercices · 18 séries        │
│  · Développé couché  4 séries   │  ← read-only list (max 8 lines then "+ N autres")
│  ⚠ 1 exercice inconnu sera créé │  ← caption warm (routines.share.unknownExercises)
│  [ Ajouter ]  (primary lg)      │
│  Annuler (ghost)                │
└─────────────────────────────────┘
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Title | Ajouter à mes routines (routines.share.importTitle) | — |
| Caption | partagée par {{name}} (routines.share.sharedBy) | omitted when absent |
| Warning | `{{count}} exercice(s) inconnu(s) sera/seront créé(s)` (routines.share.unknownExercises_one/_other) | unknown ids → custom exercises |
| Button | Ajouter (common.add) | creates an independent copy → toast (routines.toast.imported) |
| Share (sender) | share sheet title "Routine PRSET : {{title}}" (routines.share.fileTitle) | export via `expo-sharing` |
| Error | Fichier invalide (routines.share.invalidFile) | toast |

**Spec refs.** `specs/04-routines-programmes.md` §4.5.
