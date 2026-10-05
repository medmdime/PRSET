# Exercises — screen specs

> Written wireframes in the style of `specs/13-maquettes-logger.md`: viewport 390 × 844, 4-pt grid,
> screen margins 16, sizes in pt taken from `src/theme/tokens.ts` (`space`, `radius`, `type`, `touch`).
> Legend: `░` translucent chrome (blur) · `▓` solid surface / primary button · `◉` primary action ·
> `═` hairline · `[ ]` button · `( )` toggle/segment · `…` truncation. Labels are the FRENCH strings
> with their i18n key in parentheses, e.g. `Démarrer (workout.start)`.
>
> Shared rules: the list is the unified index (catalogue ∪ custom, `buildIndex` + `searchIndex`);
> a custom exercise ranks before a catalogue homonym and wears the "Perso" badge. Media: thumbnail
> on the `c.s2` tile — the bundled line illustration tinted `c.t1` (`wg:` key, `ExerciseThumb`), the user's
> photo for a custom exercise, or the initials. No limits on
> custom exercises, no locked chart periods (everything is free).

---

## Exercises tab · route `/(tabs)/exercises` · ticket T-040

**Purpose.** Find any exercise in two taps, filter by muscle/equipment, open its page, create a custom one.
**Entry points.** Tab bar item 4. **Exit.** Row tap → exercise page; ＋ → form.
(Selection mode for the logger/editor is a different route, `/exercise/picker`, T-013.)

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  ← app bar 56
  Exercices (type.title)         [＋]  ← IconButton 44 → /exercise/edit
┌─────────────────────────────────┐
│ 🔍 Rechercher un exercice    (✕)│  ← search Field h 44, radius 12, clear button when text
└─────────────────────────────────┘
 [Muscle ▾] [Matériel ▾]   ( A→Z | Fréquents | Récents )   ← 2 Chips 32 + SegmentedControl 36
 Pectoraux ✕  Barre ✕                                        ← active filter chips row (only if any)

┌─────────────────────────────────┐
│ [▣] Développé couché            │  ← row h 64: thumbnail 40 · name headline · muscle caption
│     Pectoraux · Barre           │
├═════════════════════════════════┤
│ [▣] Développé couché prise ser… │
│     Pectoraux · Barre    PERSO  │  ← Perso badge: micro caps pill, c.s2 bg, c.t2 text
└─────────────────────────────────┘
   … FlatList, sticky letters when sort = A→Z (section headers micro caps)
░░░░░░░░░ TAB BAR ░░░░░░░░░
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | Title | Exercices (exercises.title) | — | — |
| App bar | IconButton ＋ 44 | a11y Créer un exercice (exercises.create) | `router.push('/exercise/edit')` | — |
| Search | Field | Rechercher un exercice (exercises.searchPlaceholder) | in-memory `searchIndex`, 0 ms debounce; clear ✕ (common.clear) | keyboard "search" return; results count a11y announce |
| Filters | Chip | Muscle (exercises.filters.muscle) · Matériel (exercises.filters.equipment) | open Filter sheet (below); filled when ≥ 1 selected, label becomes "Muscle · 2" (exercises.filters.withCount) | — |
| Filters | SegmentedControl | A→Z (exercises.sort.alpha) · Fréquents (exercises.sort.frequent) · Récents (exercises.sort.recent) | sort using `usageStats()`; persisted in MMKV `exercises.sort` | default A→Z |
| Filters | Active chips row | `{{label}} ✕` | remove one filter; "Tout effacer" (exercises.filters.clearAll) at the end | hidden when none |
| List | Row h 64 | name · `{{muscle}} · {{equipment}}` (muscles.*, equipment.*) | tap → `/exercise/[id]`; tap on thumbnail plays the three frames of the illustration once, in place (spec 05.1) | Perso badge (exercises.custom); archived customs not listed |
| List | Section header (A→Z only) | letter | sticky | — |

**Filter sheet** (`ExerciseFilterSheet`, snap '70%'): title "Muscles" (exercises.filters.muscleTitle) /
"Matériel" (exercises.filters.equipmentTitle); wrap of toggle chips (16 muscles / 9 equipment, labels
`muscles.*` / `equipment.*`), multi-select; footer "Effacer" (common.clear) ghost + "Voir {{count}}
exercices" (exercises.filters.apply) primary lg. Chips use `@rn-primitives/toggle-group` (multiple).

**States.** No result: EmptyState "Aucun exercice pour « {{query}} »" (exercises.emptySearch.title) +
body "Vérifie l'orthographe ou crée-le." (exercises.emptySearch.body) + CTA "Créer « {{query}} »"
(exercises.emptySearch.cta) → form prefilled with the name. Loading: 8 skeleton rows (first paint only).
**Accessibility.** Row label "Développé couché, pectoraux, barre, exercice perso". Search field
`accessibilityRole="search"`. Thumbnail tap has its own label "Voir l'animation" (exercises.playMedia).
**Spec refs.** `specs/05-exercices.md` §5.1, `specs/15-catalogue-exercices.md` §15.3, §15.8; board "3.3 Sélecteur" (row anatomy).

---

## Exercise page · route `/exercise/[id]` · ticket T-041

**Purpose.** Everything about one exercise: how to do it, what I did, how I progress, my records.
**Entry points.** List row, logger block name (opens as modal sheet), workout detail, records, history.
**Exit.** ‹ back / ✕ when modal.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
  ‹                     [＋ Ajouter]   ← Button secondary sm 36, only when a workout is active (or editor open)
┌─────────────────────────────────┐
│        [ media 16:9, loop ]     │  ← expo-image, radius 16; placeholder = silhouette mini + name
└─────────────────────────────────┘
  Développé couché (type.h 24)
  Pectoraux · Barre · Poids & reps      ← caption (muscles.*, equipment.*, measureTypes.*)
  ( À propos | Historique | Graphiques | Records )   ← SegmentedControl 36, sticky under the app bar
  ─────────── tab content ───────────
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | IconButton back / ✕ | Retour (common.back) / Fermer (common.close) | back / dismiss modal | — |
| App bar | Button secondary sm | Ajouter (common.add) — a11y Ajouter à la séance (exercises.page.addToWorkout) / Ajouter à la routine (exercises.page.addToRoutine) | appends to the active workout / open editor, toast "Ajouté à la séance" (exercises.page.addedToWorkout) | hidden otherwise |
| Header | Custom badge + menu | PERSO (exercises.custom) · IconButton ⋯: Modifier (common.edit) · Archiver (exercises.form.archive) | custom only | — |
| Tabs | SegmentedControl (`@rn-primitives/tabs`) | À propos (exercises.tabs.about) · Historique (exercises.tabs.history) · Graphiques (exercises.tabs.charts) · Records (exercises.tabs.records) | remembers last tab per session | — |

### Tab À propos

```
  [ Silhouette front + back, 160 pt ]      ← primary solid, secondary hatched, tap region → muscle name tooltip
  Muscles : Pectoraux — Triceps, Épaules   ← caption (exercises.page.musclesLine)
  COMMENT FAIRE                            ← micro caps (exercises.page.stepsTitle)
  1  Allonge-toi sur le banc…              ← numbered list, body, number in num c.t3
  2  …
  ERREURS FRÉQUENTES                       ← micro caps (exercises.page.mistakesTitle)
  •  Rebondir la barre…                    ← body c.t2
  ALTERNATIVE                              ← micro caps (exercises.page.alternativeTitle)
┌─────────────────────────────────┐
│ [▣] Développé couché haltères › │  ← row h 64 → its page
└─────────────────────────────────┘
  Barre par défaut : 20 kg                 ← caption (exercises.page.defaultBar), when bar != null
```

Without steps (spec 15.6): silhouette + muscles + alternative only; no empty-state text.
Custom exercise: silhouette + muscles + "Exercice perso — modifie-le depuis ⋯" (exercises.page.customHint).

### Tab Historique

```
┌─────────────────────────────────┐
│ Push A · mar. 10 août           │  ← headline + caption date (date-fns "EEE d MMM"), tap → /workout/[id]
│ SÉRIE  KG   REPS   RPE          │  ← micro caps (workout.columns.*)
│  W     40   10                  │
│  1     80    8     8  🏆        │  ← 🏆 pill (white) when pr_flags non-empty
│  2     80    8                  │
└─────────────────────────────────┘
… newest first, `exerciseHistory` paginated 20, footer "Charger plus" (common.loadMore)
```

Empty: EmptyState "Pas encore d'historique" (exercises.page.emptyHistory.title) + "Fais cet exercice une
première fois pour voir ta progression." (exercises.emptyChart) + CTA "Démarrer une séance"
(workout.startEmpty) → hub.

### Tab Graphiques

```
  ( 1M | 3M | 6M | 1A | Tout )                      ← PeriodControl 36 (periods.*), all free
┌─────────────────────────────────┐
│ Poids le plus lourd     (hSm)   │  ← card per chart, 5 cards stacked, gap 12
│ 3 derniers mois         (capt.) │
│ 104,5 kg   +16,5 kg   98,3 kg 12 juil. │  ← numLg current · delta success/fail · caption previous best + date
│ [ LineChart h 160 ]             │
└─────────────────────────────────┘
```

| Card | Title (key) | Subtitle (key) | Chart |
|---|---|---|---|
| 1 | Poids le plus lourd (exercises.charts.maxWeight) | `{{period}}` (periods.label.*) | LineChart, kg |
| 2 | 1RM estimé (exercises.charts.e1rm) | `{{period}} · Epley` (exercises.charts.e1rmSubtitle) | LineChart, kg |
| 3 | Volume par séance (exercises.charts.volume) | `{{count}} dernières séances · échauffements exclus` (exercises.charts.volumeSubtitle) | BarChart, kg (tonnes format ≥ 10 t) |
| 4 | Reps max en une série (exercises.charts.maxReps) | `{{period}}` | LineChart, reps |
| 5 (cardio only) | Distance / allure (exercises.charts.cardio) | `{{period}}` | LineChart km or min/km, toggle "Distance / Allure" (exercises.charts.distance / exercises.charts.pace) |

Interactions: tap/long-press = cursor tooltip (value `num` + date caption + "Voir la séance"
(exercises.charts.seeWorkout) link → `/workout/[id]`). Delta chip = today vs first point of the period.
Cards 1–4 hidden for `duration`/`cardio` types where not applicable (duration: cards 4 only as "Temps max").
Empty (no completed set in period): card body shows `exercises.emptyChart` in caption, chart area 80 pt.

### Tab Records

```
┌──────────────┐ ┌──────────────┐
│ Poids max    │ │ 1RM estimé   │   ← 2×2 cards: micro caps title · numLg value · caption date (records tap → workout)
│ 130 kg       │ │ 104,5 kg     │
│ il y a 4 j   │ │ aujourd'hui  │
└──────────────┘ └──────────────┘
┌──────────────┐ ┌──────────────┐
│ Volume max   │ │ Reps max     │
│ 4 200 kg     │ │ 12 @ 70 kg   │
└──────────────┘ └──────────────┘
  MEILLEURES REPS PAR PALIER              ← micro caps (exercises.records.tableTitle)
│ REPS   POIDS      DATE        │        ← header micro caps
│  1     130 kg     12 juil.  › │        ← row h 44, tap → workout
│  2     —                      │        ← empty tier greyed c.t5
│  …  12                        │
│  13+   70 kg      3 mai       │
```

| Element | Label FR (key) |
|---|---|
| Cards | Poids max (exercises.records.maxWeight) · 1RM estimé (exercises.records.e1rm) · Volume max (séance) (exercises.records.sessionVolume) · Reps max (série) (exercises.records.maxReps) |
| Card date | aujourd'hui (common.today) / il y a {{time}} (common.ago) |
| Table | Meilleures reps par palier (exercises.records.tableTitle) · REPS (exercises.records.colReps) · POIDS (exercises.records.colWeight) · DATE (exercises.records.colDate) · 13+ (exercises.records.thirteenPlus) |
| Empty | Pas encore de record (exercises.records.empty) |

**Accessibility.** Charts expose a text summary ("1RM estimé : 104,5 kg, +16,5 kg sur 3 mois") as
`accessibilityLabel`; tables are real rows with labels. Font scale 1.3: card grid becomes 1 column.
**Spec refs.** `specs/05-exercices.md` §5.2 a–d, `specs/11-design-system.md` §11.9, board "4.2 Fiche exercice — onglet Graphiques".

---

## Custom exercise form · route `/exercise/edit` (`?id=` to edit, `?name=` to prefill) · ticket T-042

**Purpose.** Create or edit a personal exercise with closed vocabularies only.
**Entry.** ＋ on the tab, "Créer un exercice" in the picker, empty-search CTA, page menu Modifier. **Exit.** Enregistrer / Annuler.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
  Annuler      Nouvel exercice      [Enregistrer]
┌─────────────────────────────────┐
│ [ 📷 Photo (optionnelle) ]      │  ← 96×96 tile, radius 16, tap → image picker sheet (Prendre une photo / Galerie / Retirer)
└─────────────────────────────────┘
  Nom *                                       ← label caption
┌─────────────────────────────────┐
│ Développé couché prise serrée   │  ← Field h 48
└─────────────────────────────────┘
  Nom anglais (optionnel)          [ Field ]
  Type de mesure *                 [ Poids & reps            ▾ ]   ← select row h 48 → sheet
  Muscle principal *               [ Pectoraux               ▾ ]
  Muscles secondaires              [ Triceps, Épaules        ▾ ]   ← multi
  Matériel                         [ Barre                   ▾ ]
  Poids de la barre                [ − ] [ 20 ] [ + ] kg          ← only when Matériel = Barre / Smith
  ─────────────────────────────────
  Archiver cet exercice            ← destructive ghost, edit mode only
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | Ghost sm | Annuler (common.cancel) | dirty guard (routines.editor.discard* reused as common: exercises.form.discardTitle/body) | — |
| App bar | Title | Nouvel exercice (exercises.form.newTitle) / Modifier l'exercice (exercises.form.editTitle) | — | — |
| App bar | Button success sm | Enregistrer (common.save) | validate → `createCustomExercise` / `updateCustomExercise` → back; toast "Exercice enregistré" (exercises.form.toastSaved) | disabled until name + measure type + primary muscle set |
| Body | Photo tile | Photo (optionnelle) (exercises.form.photo) · Prendre une photo (common.takePhoto) · Choisir dans la galerie (common.pickPhoto) · Retirer la photo (common.removePhoto) | copies into documents dir | — |
| Body | Field | Nom (exercises.form.name) · placeholder "Ex. : Développé couché prise serrée" (exercises.form.namePlaceholder) | 2–60 chars; error "Le nom est obligatoire" (exercises.form.errorName) | — |
| Body | Field | Nom anglais (optionnel) (exercises.form.nameEn) | — | — |
| Body | Select row (`@rn-primitives/select` or Sheet) | Type de mesure (exercises.form.measureType) — options measureTypes.* with helper lines (exercises.form.measureTypeHelp.*) | required | — |
| Body | Select row | Muscle principal (exercises.form.primaryMuscle) — 16 options muscles.* | required | — |
| Body | Multi-select sheet | Muscles secondaires (exercises.form.secondaryMuscles) | toggle chips, excludes the primary | value "Aucun" (common.none) |
| Body | Select row | Matériel (exercises.form.equipment) — 9 options equipment.* | default Autre | — |
| Body | Stepper | Poids de la barre (exercises.form.barWeight) | 20 / 15 / 10 / custom, step 2,5 | visible for barre / smith |
| Footer | Ghost destructive | Archiver cet exercice (exercises.form.archive) | ConfirmDialog title "Archiver « {{name}} » ?" (exercises.form.archiveTitle) body "Il disparaît de la bibliothèque, ton historique est conservé." (exercises.form.archiveBody) → `archiveCustomExercise` → back | edit mode only |

**Select sheet** (generic `OptionSheet`): title = field label, list of rows h 48 with radio (single) or
check (multi), search field when > 10 options, footer "Valider" (common.validate) for multi.

**States.** Offline: no change. Duplicate name of a catalogue exercise: caption warning "Un exercice du
catalogue porte ce nom ; le tien sera affiché en premier." (exercises.form.duplicateHint).
**Accessibility.** Required fields announced "obligatoire" (common.required); select rows are
`accessibilityRole="button"` with value.
**Spec refs.** `specs/05-exercices.md` §5.3, `specs/15-catalogue-exercices.md` §15.5.
