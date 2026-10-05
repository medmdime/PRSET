# Séance (hub, logger, picker, keyboard, timer, plates, summary, celebration, share) — screen specs

> Written wireframes in the style of `specs/13-maquettes-logger.md`: viewport 390 × 844, 4-pt grid,
> screen margins 16, sizes in pt from `src/theme/tokens.ts`. Legend: `░` translucent chrome · `▓` solid
> surface / primary button · `◉` primary action · `═` hairline · `[ ]` button · `( )` toggle/segment.
> Labels are the FRENCH strings with their i18n key.
>
> **Spec 13 is the drawing.** Sections below that spec 13 already draws (13.1 hub, 13.2 logger, 13.3
> SetRow, 13.4 keyboard, 13.5 timer, 13.6 finish modal, 13.7 summary, 13.8 banner, 13.9 plates) are
> not redrawn: this file adds what 13 leaves implicit — every tappable element with its label, key,
> behaviour and states, plus the screens 13 does not cover (picker, popovers, reorder, settings sheet,
> routine-update diff, celebration, share, edge cases). Read the § of spec 13 first, then the table.

---

## 3.1 Hub Séance · route `/(tabs)/workout` · ticket T-011 — drawing: spec 13 §13.1

**Purpose.** Start, resume or repeat a workout in one tap. **Entry.** Centre tab (default tab after onboarding). **Exit.** Tabs; any start → `/logger` pushed from the bottom (spring 0.8/0.30).

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | Text title | Séance (workout.hubTitle) | — | — |
| Body top | primary Button lg 56 | Démarrer une séance vide (workout.startEmpty) | `startEmpty()` → `/logger` | replaced by the "Séance en cours" card while a workout is active |
| Body top | ghost Button md 44 | ↺ Répéter la dernière séance (workout.repeatLast) | `repeatLast()` → `/logger` | hidden when no completed workout; disabled while active |
| In-progress card | Card with 1-pt border c.primary | Séance en cours (workout.inProgress) · title · chrono (type.num tabular, live) · Reprendre (workout.resume, primary sm) · Abandonner (workout.abandon, ghost sm) | Reprendre → `/logger` · Abandonner → Abandon ConfirmDialog (see §3.2 menu) | shown instead of the primary button when `activeWorkout != null` |
| Section | Text micro | MES ROUTINES (workout.myRoutines) | — | — |
| Routine card | Card 16 / padding 16 / gap 12 | title (headline) · exercise preview 1 line caption ("Développé couché · Dips · …") · last used caption (routines.lastUsed "il y a {{relative}}" / routines.neverUsed "Jamais utilisée") · Démarrer (workout.start, secondary sm 36) | body tap → `/routine/[id]` · Démarrer → `startFromRoutine(tree)` → `/logger` | Démarrer disabled while a workout is active |
| Folder row | h 48, chevron animated spring(1.0/0.3) | {{name}} · {{count}} routines (routines.folderCount_one/_other) | expands from displayed height; drag-reorder long-press 300 ms | — |
| Empty state | EmptyState | Crée ta première routine (workout.hub.emptyRoutinesTitle) · body (workout.hub.emptyRoutinesBody) · Voir les routines (workout.hub.goToRoutines, secondary) | → `/(tabs)/routines` | when no routine exists |

**States.** Active workout + routines list: the card sits on top, everything else stays. Font scale 1.3: card texts wrap.

---

## 3.2 Logger · route `/logger` (`?edit={{id}}` edit mode T-024, `?pastDate=1` past-log T-055) · tickets T-012, T-014, T-020, T-025 — drawing: spec 13 §13.2

**Purpose.** Log sets with one hand between two sets. **Entry.** Any start action, banner tap, cold start with an active workout (redirect). **Exit.** ✕ = minimise (never abandons); Terminer → finish flow.

### Header (h 56, translucent)

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Left | IconButton 44 ✕ | — (workout.minimizeA11y "Réduire la séance") | minimise to the banner (T-018) | edit mode: ✕ = Annuler les modifications ConfirmDialog (workout.edit.discardTitle / discardBody) |
| Centre | title Pressable, chevron ▾ | workout.title (default workout.defaultTitleMorning / Noon / Evening) | inline `TextInput` (maxLength 60), commits on blur/return | — |
| Centre below | Text num tabular | chrono `formatChrono` | live, never jumps | edit mode: frozen, shows the duration; past-log: "—" until end time set |
| Right | Button success sm 36 | Terminer (workout.finish) | → finish flow (§3.10) | edit mode label: Enregistrer (common.save) |
| Right | IconButton 44 ⋯ → Menu anchored | Ajuster l'heure de début (workout.menu.adjustStart) · Réorganiser les exercices (workout.menu.reorder) · Paramètres de séance (workout.menu.settings) · Abandonner la séance (workout.menu.abandon, destructive) | see §3.2c/§3.2d | edit mode: no Abandonner (replaced by Supprimer la séance, destructive → detail delete dialog) |

### Timer banner (h 64, under the header) — spec 13 §13.5, ticket T-016

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Ring 40 + Text num | remaining `m:ss` (a11y workout.timer.remainingA11y "Repos : {{time}} restant") | tap the time → quick-set popover (§3.5) |
| ghost Button sm | −15 s (workout.timer.minus15) | subtract, min 0:15 |
| ghost Button sm | +15 s (workout.timer.plus15) | add, max 10:00 |
| ghost Button sm | Passer (workout.timer.skip) | ends the timer (no notification) |
| Caption (small, right) | {{exercise}} · série {{n}} (workout.timer.context) | which set started it |

### Exercise block (Card 16, gap 12) — spec 13 §13.2

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Header | thumbnail 40 + name headline (Pressable) | exercise name | opens the exercise page as a **sheet** (`Sheet snap ['90%']` hosting `/exercise/[id]` content) — the workout stays | superset: 4-pt vertical bar in `SUPERSET[group % 6]` at the card's left edge, linking blocks |
| Header | note caption c.t3 (if pref note) | exercise pref note | tap = edit note (same as menu) | — |
| Header | IconButton 44 ⋯ → Menu | Ajouter une note (workout.block.note) · Créer un superset (workout.block.supersetCreate) / Rompre le superset (workout.block.supersetBreak) · Remplacer l'exercice (workout.block.replace) · Réorganiser (workout.menu.reorder) · Timer de repos (workout.block.restTimer) · Poids de la barre (workout.block.barWeight) · Supprimer de la séance (workout.block.remove, destructive) | Note → inline Field under the header (persisted in `exercise_prefs`, placeholder workout.block.notePlaceholder) · Superset → selection mode: other blocks show a checkbox, bottom sheet "Lier {{count}} exercices" (workout.block.supersetLink) · Remplacer → picker single-select (§3.3) · Timer → quick-set popover with "Par défaut pour cet exercice" checked · Poids de la barre → popover 20 / 15 / 10 / Autre (workout.block.barOptions.*) + custom field · Supprimer → immediate, toast (workout.block.removedToast) with Annuler | Poids de la barre only for `equipment === 'barre'` |
| Table header | micro c.t3 ×5 | SÉRIE (workout.columns.set) · PRÉCÉDENT (workout.columns.previous) · KG (workout.columns.kg) / LB (workout.columns.lb) · REPS (workout.columns.reps) · ✓ | — | by measure type: reps → +KG (workout.columns.plusKg); assisted → −KG (workout.columns.minusKg); duration → TEMPS (workout.columns.time); cardio → KM (workout.columns.km) · TEMPS; RPE column (workout.rpe) when `showRpe` |
| Rows | SetRow (spec 13 §13.3, T-014) | a11y (workout.setA11y "Série {{n}}, {{weight}} kilos, {{reps}} répétitions, {{status}}") · status values (workout.setDone "validée" / workout.setTodo "non validée") | see §13.3 | — |
| Footer | ghost Button sm, full width | + Ajouter une série (workout.addSet) | `addSet` duplicating the previous | — |

### Page footer

| Element | Label FR (key) | Behaviour |
|---|---|---|
| secondary Button md, full width | + Ajouter un exercice (workout.addExercise) | → picker (§3.3) multi-select |
| ghost destructive Button md | Annuler la séance (workout.cancelWorkout) | Abandon ConfirmDialog |

### 3.2a Set-type popover (tap on the SÉRIE pill) — `@rn-primitives/popover`, anchored to the pill

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Title | Type de série (workout.setTypeSheetTitle) | — |
| Option W (c.warm) | Échauffement (workout.setTypes.W) · montée en charge — exclu du volume (workout.setTypes.WDesc) | `updateSet({ setType: 'W' })` |
| Option N | Normale (workout.setTypes.N) · série de travail (workout.setTypes.NDesc) | — |
| Option F (c.fail) | Échec (workout.setTypes.F) · menée à l'échec (workout.setTypes.FDesc) | — |
| Option D (c.drop) | Drop set (workout.setTypes.D) · réduction de charge enchaînée (workout.setTypes.DDesc) | — |
| Destructive row | Supprimer la série (workout.deleteSet) | same as swipe delete (toast undo) |

### 3.2b Set-deleted toast — spec 13 §13.3

| Element | Label FR (key) |
|---|---|
| Toast 5 s | Série supprimée (workout.setDeleted) · action Annuler (common.undo) |

### 3.2c Adjust start time (menu) — `@react-native-community/datetimepicker` in a Sheet

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Sheet title | Heure de début (workout.adjustStart.title) | — |
| Date-time picker (mode datetime, max = now) | — | live value |
| primary Button | Enregistrer (common.save) | `updateWorkout({ startedAt })`; chrono recomputes |
| ghost Button | Annuler (common.cancel) | dismiss |

### 3.2d Workout settings sheet (menu › Paramètres de séance) — ticket T-020

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Sheet title | Paramètres de séance (workout.menu.settings) | — |
| Row + Stepper | Timer de repos par défaut (workout.settingsSheet.restDefault) value `m:ss` | 0:30 → 5:00 step 15 → `settings.restDefaultS` |
| Row + Toggle | Démarrage automatique du timer (workout.settingsSheet.restAutoStart) | `restAutoStart` |
| Row + Toggle | Afficher le RPE (workout.settingsSheet.showRpe) | `showRpe` (table re-renders) |
| Row + Toggle | Garder l'écran allumé (workout.settingsSheet.keepAwake) | `keepAwake` |
| Row + Toggle | Repos après la dernière série d'un superset (workout.settingsSheet.supersetRest) | `supersetRestAfterLastOnly` |
| Caption link | Tous les réglages (workout.settingsSheet.allSettings) | dismiss → `/settings/workout` |

### 3.2e Abandon ConfirmDialog (menu › Abandonner, footer › Annuler la séance, hub card › Abandonner)

| Element | Label FR (key) |
|---|---|
| Title | Abandonner la séance ? (workout.abandonDialog.title) |
| Body | Rien ne sera enregistré. (workout.abandonDialog.body) |
| Destructive | Abandonner (workout.abandon) → `abandonWorkout` → `/(tabs)/workout` |
| Ghost | Continuer la séance (workout.unvalidated.continue) |

### 3.2f Edge cases — ticket T-025

| Trigger | Element | Label FR (key) |
|---|---|---|
| > 8 h since start (on foreground) | Sheet, non-dismissable by scrim | Séance oubliée ? (workout.longWorkout.title) · Elle a commencé il y a {{hours}} h. Termine-la avec la bonne heure de fin. (workout.longWorkout.body) · datetime picker (end) · Terminer maintenant (workout.longWorkout.finish, primary) · Je m'entraîne encore (workout.longWorkout.stillTraining, ghost) |
| 150 sets reached | Toast | Limite de 150 séries atteinte pour cette séance (workout.setLimitToast) |
| App killed / rebooted | none — exact restore | — |
| Edit mode banner (T-024) | Card level 2 under the header, h 40 | Modification d'une séance passée — le chrono est figé (workout.edit.banner) |

---

## 3.3 Exercise picker · route `/exercise/picker?mode=workout|routine|replace&returnTo=…` · ticket T-013 — board "3.3 Sélecteur d'exercices — mode sélection multiple"

**Purpose.** Find and add one or several exercises in seconds, keeping the order of selection. **Entry.** "+ Ajouter un exercice" (logger, routine editor), "Remplacer l'exercice" (single mode), Créer un exercice. **Exit.** Ajouter (n) / Ajouter en superset / Annuler.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  header 56 — full-screen modal presented from the bottom
 Annuler          Ajouter un exercice          Créer     ghost sm · type.headline · ghost sm (link)
┌───────────────────────────────────┐
│ ⌕ Rechercher un exercice          │  Field h 44, radius 12, c.s1, autoFocus, clear ×
└───────────────────────────────────┘
 (Pectoraux) (Épaules) (Triceps) (Barre) …    filter Chips row, horizontal scroll, h 32, gap 8:
                                             first chip "Tous" then muscles (16) then equipment (9), cumulative
 Tri : Fréquents ▾                            small menu: A→Z · Fréquents · Récents (exercises.sort.*)

 ┌ 40 ┐ Développé couché                 ①   row h 60: thumbnail 40 radius 8 · name headline · muscle · equipment
 │ GIF│ Pectoraux · Barre                     caption c.t3 · right: selection box 24 (empty circle, or filled pill
 └────┘                                       with the ORDER NUMBER ①②③ — "l'ordre d'ajout, pas une coche")
 ┌────┐ Développé incliné haltères      ②
 ┌────┐ Développé militaire   Perso     ○     "Perso" badge Chip xs after the name for custom exercises
 …
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  bottom dock (only when ≥ 1 selected), translucent
 [ ◉ Ajouter (3) ]   [ Ajouter en superset ]   primary lg (flex 1) · secondary md (only when ≥ 2)
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Header left | ghost Button sm | Annuler (common.cancel) | dismiss, nothing added | — |
| Header centre | Text headline | Ajouter un exercice (workout.picker.title) / Remplacer l'exercice (workout.block.replace) in replace mode | — | — |
| Header right | ghost Button sm | Créer (workout.picker.create) | → `/exercise/edit?returnTo=picker` (T-042); on save the new exercise is pre-selected | — |
| Search | Field | placeholder ⌕ Rechercher un exercice (workout.picker.searchPlaceholder) | in-memory `searchIndex` on every keystroke (no debounce) | clear × (common.clear) |
| Filters | Chip row | Tous (workout.picker.all) · muscles (muscles.*) · equipment (equipment.*) | cumulative toggles; active chips first | horizontal scroll, snap |
| Sort | Menu trigger caption | Tri : {{sort}} (exercises.sort.label) · A→Z (exercises.sort.az) · Fréquents (exercises.sort.frequent) · Récents (exercises.sort.recent) | `usageStats` | default Fréquents |
| Row | Pressable h 60 | name · {{muscle}} · {{equipment}} · Perso (exercises.custom) | toggles selection; selection order number appears with spring('snappy'); selection haptic | replace mode: single select, dock button = Remplacer (workout.block.replace) |
| Row thumbnail | expo-image 40 | — | tap = plays the GIF inline 3 s (T-045) | placeholder silhouette when no media |
| Dock | primary Button lg | Ajouter ({{count}}) (workout.picker.add) | `addWorkoutExercise` ×n in selection order → back | count 0 → dock hidden |
| Dock | secondary Button md | Ajouter en superset (workout.picker.addSuperset) | adds all with a new `supersetGroup` | only when ≥ 2 selected |
| Empty results | EmptyState | Aucun exercice pour « {{query}} » (workout.picker.noResults) · Créer « {{query}} » (workout.picker.createFromQuery, secondary) | → create form pre-filled with the query as name | — |

**States.** Offline: identical (bundled catalogue). Loading: none. Font scale 1.3: rows grow to 72, badges wrap.
**Accessibility.** Rows: "Développé couché, pectoraux, barre, sélectionné en position 1". Dock buttons announce the count.
**Spec refs.** 03 §3.8, 05 §5.1, 15 §15.3, board "3.3".

---

## 3.4 Numeric keyboard · component (no route) · ticket T-015 — drawing: spec 13 §13.4

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Toolbar left | IconButton 44 🧮 | — (workout.keyboard.plates "Calculatrice de plaques") | opens plate calculator (§3.6) over the keyboard | only for weight fields |
| Toolbar | Button sm | W/F/D (workout.keyboard.setType) | set-type popover anchored to the button | — |
| Toolbar | Button sm | RPE (workout.rpe) | RPE popover: 6 → 10 step 0,5, `@rn-primitives/toggle-group`, "Effacer" (common.clear) | only when `showRpe` |
| Toolbar right | Button sm (primary when last field) | Suivant (common.next) → becomes ✓ (a11y workout.keyboard.validate "Valider la série") on the last field of the row | focus next field → next row; ✓ = validate the set without lifting the thumb | set already validated → stays "Suivant": it saves the value and moves on, it never un-validates (M-026) |
| Stepper row | − / + Buttons 48 + value type.numLg (numXl does not fit a 48 pt row: its line box is shorter than its glyphs, M-026) | − (workout.keyboard.decrement a11y) · + (workout.keyboard.increment a11y) | ± `settings.weightIncrement` (1 rep for reps, 5 s for time, 0,1 km for distance); long-press = accelerating repeat; selection haptic per tick | — |
| Keys | 12 keys 72 × 56, type.num 22 | 7 8 9 / 4 5 6 / 1 2 3 / , 0 ⌫ (a11y workout.keyboard.decimal "virgule", workout.keyboard.backspace "effacer") | edits the focused field's draft; `,` only for weight/distance. A field that already holds a value behaves like selected text: the first key replaces it, ⌫ empties it, − / + step from it (M-026). The focused cell of the row shows the draft as it is typed | lb unit → same keys |
| Handle | 36 × 4 | — | drag down to dismiss (catchable) | — |

**States.** Non-modal (no scrim): the list scrolls, ✓ of other rows still work. The panel is pulled down by its grabber or its toolbar (not by the keys, which act on touch-down): it follows the finger and leaves past a third of its height or on a flick, otherwise it springs back; docking the session sheet also puts it away. The set-type and RPE menus open above the toolbar on an opaque `c.sheet` surface, one row per type with its full label. Reduced motion: no spring on open. The list pads its end by the keyboard's height and brings the row that takes the focus to a third of the way down what stays visible; moving between the fields of one row does not scroll. **Spec refs.** 03 §3.5, 13 §13.4.

---

## 3.5 Rest-timer quick-set popover (tap the time in the banner) · ticket T-016 — spec 13 §13.5 C

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Wheel picker (or 20 Chips) 0:30 → 5:00 step 15 s | values `m:ss` | selecting applies immediately to the running timer |
| Checkbox (`@rn-primitives/checkbox`) | Par défaut pour cet exercice (workout.timer.defaultForExercise) | `setExercisePrefs({ restSeconds })` |
| Caption | Réglage global : {{time}} (workout.timer.globalDefault) | link → workout settings sheet |
| Timer-end notification (background) | Repos terminé — {{exercise}}, série {{n}} (workout.timer.notificationTitle / notificationBody) | local notification, tap → app |
| In-app end | none — ring "slams", banner dematerialises, medium haptic | — |

---

## 3.6 Plate calculator · Sheet over the keyboard · ticket T-017 — drawing: spec 13 §13.9

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Title | Text headline | Calculatrice de plaques (plates.title) | — | — |
| Bar select | Menu trigger | Barre {{kg}} kg (plates.bar) · options 20 / 15 / 10 / Autre… (plates.barOptions.custom) | changes `barKg` for this exercise (`exercise_prefs`) | custom → small Field |
| Target | Field num (+ − steppers 2,5) | Cible (plates.target) · unit | recomputes `computePlates` on each keystroke | — |
| Drawing | Skia bar 358 × 96 | — a11y (plates.drawingA11y "{{perSide}} par côté") | plates slide in from the edges spring(1.0/0.30); competition colours `PLATES` | unreachable → remainder text in c.warm |
| Text | caption | Par côté : {{list}} (plates.perSide + plates.perSideList "1 × 25 · 1 × 15") | — | — |
| Text | caption c.warm | Reste non chargeable : {{kg}} — {{closest}} kg possible (plates.remainder / plates.unreachable) | — | only when unreachable |
| Link | ghost sm | Inventaire de plaques… (plates.inventory) | secondary Sheet: one row per plate (25 · 20 · 15 · 10 · 5 · 2,5 · 1,25) with a Stepper "paires" (plates.pairs_one/_other) → `settings.plateInventory` | — |
| Dock | primary Button lg | Appliquer (plates.apply) | writes the loaded weight into the focused KG field, dismiss | — |

---

## 3.7 Session sheet, docked and full · global component · tickets T-018, M-020 — motion: `docs/MOTION.md` §1–2

The session is one sheet above the tab navigator (`SessionSheet`). It exists as long as a workout is in progress.

```
full                                    docked
┌──────────── ▬ ────────────┐
│ ✕  Push ▾          Terminer ⋯│
│    34:40                    │
│ … exercise list …           │
│                             │           ┌──────────── ▬ ────────────┐
│ Ajouter un exercice         │           │ ●  Push                  ◔ │  h 64, on the tab bar
│ Annuler la séance           │           │    36:12      ( + )        │  the disc of the tab bar rises into it
└─────────────────────────────┘           └────────────────────────────┘
        (tab bar off screen)               [ Profil  Historique  Séance  Exercices  Soutenir ]
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Docked bar, h 64, full width, top corners `radius.sheet`, grabber 36 × 5 | ● · {{title}} · chrono under it, on the left at the header title's place · rest ring on the right while a rest timer runs (a11y workout.banner.a11y "Séance en cours {{title}}, {{time}}, toucher pour reprendre") | tap → opens; drag up → the sheet follows the finger |
| Full sheet, top edge under the status bar | header: ✕ (workout.minimizeA11y) · title · chrono · Terminer · ⋯ | drag the top zone down (grabber + header) → the sheet follows the finger; ✕ and the Android back button dock it. The list below scrolls like any list (momentum, bounce) and never moves the sheet |
| Start | — | the sheet rises from below the screen to full in one movement |
| Discard (⋯ › Abandonner la séance, Annuler la séance, the « Séance en cours » card's Abandonner — after the confirmation) | — | the sheet slides down and fades, the workout still drawn in it; then the workout is discarded |
| Release | — | direction and speed of the finger decide between docked and full; the settle continues the finger's velocity |
| Behind the sheet | — | the screen dims with the sheet (`scrim`); the tab bar slides down out of the screen as the sheet rises and returns as it docks; while open, the bar and what is under the sheet are hidden from assistive technologies |
| End of the list | Ajouter un exercice (workout.addExercise) · Annuler la séance (workout.cancelWorkout, destructive, confirmation) | the cancel button is the last element of the list — never in a bar at the bottom, where the tab bar is |

Screens under the docked bar leave 64 pt more at the end of their lists (`useBottomInset`).

---

## 3.8 Reorder exercises · route `/logger/reorder` · ticket T-020

```
░ Annuler        Réorganiser        Terminé     ghost sm · headline · primary sm
 ≡  Développé couché                           row h 64: drag handle 44 (≡) + thumbnail 32 + name
 ≡  Dips lestés          ┐ superset bar        superset group moves as ONE block (grouped rows share the colour bar)
 ≡  Élévations latérales ┘
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Header | Réorganiser (workout.reorder.title) · Annuler (common.cancel) · Terminé (common.done) | Terminé → `reorderWorkoutExercises` |
| Row | ≡ handle a11y (workout.reorder.handleA11y "Déplacer {{name}}") | long-press 300 ms, hysteresis 10, spring('reorder'), rigid haptic on pick-up |
| a11y actions | Monter (workout.reorder.moveUp) · Descendre (workout.reorder.moveDown) | keyboard/VoiceOver reorder |

---

## 3.9 Supersets (in-logger flows) · ticket T-019

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Selection mode banner (top, h 48) | Choisis les exercices à lier (workout.superset.pick) · Annuler (common.cancel) | checkboxes appear on the other blocks |
| Dock | Lier {{count}} exercices (workout.block.supersetLink) primary lg | `setSuperset(ids, nextGroup)` |
| Block menu | Rompre le superset (workout.block.supersetBreak) | `setSuperset(ids, null)` |
| Colour bar | — a11y (workout.superset.a11y "Superset {{letter}}" A–F) | `SUPERSET[group % 6]` |

---

## 3.10 Finish flow · tickets T-021, T-022, T-023 — drawings: spec 13 §13.6 (modal), §13.7 (summary)

### 3.10a Unvalidated-sets modal (ConfirmDialog, scrim, background 0.96)

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Title | {{count}} série(s) non validée(s) (workout.unvalidated.title_one / _other) | `count` = the unvalidated sets that have something to save: typed values, or a placeholder (target, previous performance) to take them from. A blank row is not counted; with only blank rows left there is no dialog and they are dropped at the save. |
| Body | Elles ne seront pas comptées. (workout.unvalidated.body) | — |
| primary | Tout valider (workout.unvalidated.validateAll) | `validateAll()` now — each set takes its placeholder values, a row with nothing to log is removed — then the summary, which shows what will be saved |
| secondary | Les supprimer (workout.unvalidated.removeThem) | `dropUncompleted: true` at the save → summary (going back still shows the rows) |
| ghost | Continuer la séance (workout.unvalidated.continue) | dismiss |

The whole flow is `runFinishFlow` (`src/lib/finish-flow.ts`), shared by « Terminer » and the "forgotten workout"
sheet: a press while it is running, or while the summary is open, does nothing — one dialog, one summary.

### 3.10b Summary · route `/logger/summary` — spec 13 §13.7 + board "Résumé"

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Header | ghost sm ‹ | Retour (common.back) | back to the logger (nothing saved yet) | edit mode: same |
| Header | primary sm | Enregistrer (common.save) | see "Save sequence" | disabled while saving (spinner) |
| Title | Field inline (headline) | title (workout.summary.titlePlaceholder "Titre de la séance") | editable | — |
| Date | Pressable caption ▾ | {{date}} · {{time}} (workout.summary.dateTime) | datetime Sheet for start; a second row for duration (workout.summary.durationEdit "Durée : {{time}} ▾") | past-log mode: both required |
| Stats card | numLg ×3 + micro | {{duration}} / {{volume}} / 🏆 {{count}} · Durée (workout.summary.duration) · Volume (workout.summary.volume) · Records (workout.summary.records) | — | volume tonnes format |
| Records card | rows | 🏆 {{exercise}} — {{kind}} {{value}} (+{{delta}}) (workoutDetail.recordLine / recordDelta, kinds records.kind.*) | — | hidden when none; live from `detectRecords` preview |
| Silhouette | Silhouette | Muscles travaillés (workout.summary.muscles) | — | fallback: muscle Chips when T-043 absent |
| Description | Field multiline, maxLength 500 | Comment s'est passée cette séance ? (workout.summary.description) · counter {{n}}/500 (workout.summary.counter) | — | — |
| Photos | row: + tile 72 + thumbnails 72 | + Photos · Jusqu'à 3 photos (workout.summary.photos) | `ImagePicker` (camera or gallery action sheet: workout.summary.photoCamera "Prendre une photo" / photoGallery "Choisir dans la galerie") · long-press thumbnail → Retirer (common.remove) | + hidden at 3 |
| Visibility | SegmentedControl 3 | Visibilité (workout.summary.visibility) · Publique (visibility.public) · Abonnés (visibility.followers) · Privée (visibility.private) | `visibility` (default `settings.defaultVisibility`) | no social: this only drives Strava eligibility and share defaults; keep the 3 values for data compatibility |
| Strava row | Toggle | Publier sur Strava (workout.summary.strava) · caption Powered by Strava (strava.poweredBy) | `publishToStrava` (default `stravaAutoPublish`) | hidden unless `stravaConnected`; forced off + caption (workout.summary.stravaPrivateHint) when visibility = Privée |
| Dock | primary Button lg | Enregistrer la séance (workout.summary.save) | Save sequence | — |

**Save sequence** (T-021): `finishWorkout` → (1) routine diff sheet if any (§3.10c) → (2) celebration if records (§3.11) → (3) else `/workout/[id]`; toast Séance enregistrée (workout.summary.savedToast). First-ever saved workout: after (2)/(3) the share screen shows the Strava one-time prompt (T-101).

### 3.10c Routine-update diff sheet — board "Mettre à jour Push A ?"

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Title | Mettre à jour {{routine}} ? (workout.updateRoutine.title) | — |
| Body | Les charges du jour deviennent les nouvelles cibles. (workout.updateRoutine.body) | — |
| Diff rows | {{exercise}} · {{from}} → {{to}} (workout.updateRoutine.row) e.g. "Développé couché · 80 → 82,5 kg" | `routineTargetsDiff` |
| primary | Mettre à jour (workout.updateRoutine.confirm) | `applyWorkoutToRoutine` |
| ghost | Non, garder les cibles (workout.updateRoutine.keep) | continue |

---

## 3.11 PR celebration · route `/logger/celebration?workoutId=` · ticket T-022 — board "Nouveau record"

```
▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  black, pink/mauve glow nappe (GLOW) top 60 %
                ◉                     gold disc 160 (tokens.GOLD) slams in: spring('slam') ≤ 1,5 s, success
                                      haptic on the impact frame; reduced motion = fade
   Nouveau record                     type.micro c.t3 (workout.celebration.title)
   Développé couché                   type.hLg
   102,5 kg                           type.numXl tabular
   1RM estimé · +2,5 kg depuis le 12 juillet   type.caption c.t2 (workout.celebration.delta)
   ─ 2 autres records ─                caption c.t3 (workout.celebration.more_one/_other) → expands the list

┌─────────────────────────────────┐
│ ◉  Partager                     │  primary lg (workout.celebration.share)
└─────────────────────────────────┘
   Plus tard                          ghost md (common.later)
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Hero | the best record first (priority: e1rm > max_weight > reps_at_weight > session_volume) | — |
| Delta line | {{kind}} · +{{delta}} depuis le {{date}} (workout.celebration.delta) / Premier record (workout.celebration.first) | — |
| More | {{count}} autre(s) record(s) (workout.celebration.more_one/_other) | expands a list of rows (workoutDetail.recordLine) |
| primary | Partager (workout.celebration.share) | → `/logger/share?workoutId=` |
| ghost | Plus tard (common.later) | → `/workout/[id]` (replace) |

---

## 3.12 Share image · route `/logger/share?workoutId=` · ticket T-023

```
░ ✕                Partager                    IconButton 44 · headline
   ( Story 9:16 │ Post 1:1 )                   SegmentedControl (workout.share.formatStory / formatPost)
   ┌───────────────────────┐
   │      live preview     │                   Skia canvas, 9:16 = 270 × 480, 1:1 = 300 × 300, centred
   └───────────────────────┘
   FOND                                        micro
   (Noir) (Dégradé) (Photo)                    Chips (workout.share.bgBlack / bgGradient / bgPhoto; bgPhoto only if a photo exists)
   AFFICHER                                    micro
   [x] Titre  [x] Durée  [x] Volume            Toggles / Chips selectable: workout.share.showTitle / showDuration /
   [x] Records  [x] Top 3 exercices            showVolume / showRecords / showTopExercises
   PRSET watermark (always, small)             caption (workout.share.watermark)
┌─────────────────────────────────┐
│ ◉  Partager…                    │  primary lg → system share sheet (workout.share.shareSheet)
└─────────────────────────────────┘
 [ Enregistrer ]   [ Instagram Stories ]       secondary md ×2 (workout.share.saveImage / workout.share.instagram)
   — after the first saved workout, once —
┌─────────────────────────────────┐  StravaPrompt Card (T-101): Publier aussi sur Strava ? (strava.publishToo) ·
│ Publier aussi sur Strava ?      │  body (strava.publishBody) · [Connect with Strava] official button (strava.connect)
│ [Connect with Strava] Plus tard │  · Plus tard (common.later) → `stravaPromptShown = true`
└─────────────────────────────────┘
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| ✕ | — (common.close) | back |
| Format segmented | Story 9:16 (workout.share.formatStory) · Post 1:1 (workout.share.formatPost) | re-renders preview |
| Background chips | Noir (workout.share.bgBlack) · Dégradé (workout.share.bgGradient) · Photo (workout.share.bgPhoto) | — |
| Data toggles | Titre · Durée · Volume · Records · Top 3 exercices (workout.share.show*) | all on by default |
| primary | Partager… (workout.share.shareSheet) | `Sharing.shareAsync(png)` |
| secondary | Enregistrer (workout.share.saveImage) | MediaLibrary save → toast (workout.share.savedToast) |
| secondary | Instagram Stories (workout.share.instagram) | deep link if installed, else hidden |
| Error | toast (workout.share.error "Impossible de générer l'image") | — |

---

## Transverse (all logger screens)

- One-handed: every CTA in the bottom third or anchored to its trigger (spec 13 §13.10).
- Haptics: validate = light · timer end = medium · PR = success · destructive = rigid · keyboard tick = selection.
- Reduced motion: fades instead of springs, no slam, no bounce.
- Font scale 1.3: SetRow → 56 high, keyboard keys unchanged (fixed grid), summary stats wrap to 2 rows.
- Strings: every label above exists in `src/i18n/fr.json` after the merge of `src/i18n/_drafts/A-logger-home-onboarding.json`; components never hard-code text.
