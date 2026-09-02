# Profile & statistics — screen specs

> Written wireframes in the style of `specs/13-maquettes-logger.md`: viewport 390 × 844, 4-pt grid,
> screen margins 16, sizes in pt taken from `src/theme/tokens.ts` (`space`, `radius`, `type`, `touch`).
> Legend: `░` translucent chrome (blur) · `▓` solid surface / primary button · `◉` primary action ·
> `═` hairline · `[ ]` button · `( )` toggle/segment · `…` truncation. Labels are the FRENCH strings
> with their i18n key in parentheses, e.g. `Démarrer (workout.start)`.
>
> Shared rules: no social (no Abonnés / Abonnements, no public profile), no 🔒 — every period and every
> card is free. Charts follow `specs/11-design-system.md` §11.9 through `src/components/charts/*`.
> Period control values: `8S · 3M · 6M · 1A · Tout` (periods.*). Week = `settings.weekStart`.

---

## Profile tab · route `/(tabs)/profile` · ticket T-053 (dashboard T-054)

**Purpose.** Who I am, how much I train, and the door to everything personal (stats, calendar, history, body, settings).
**Entry points.** Tab bar item 5. **Exit.** Shortcuts push sub-pages; ⚙️ pushes settings.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  ← app bar 56
  Profil (type.title)              [⚙]  ← IconButton 44 → /settings
┌─────────────────────────────────┐
│ (TR)  Thomas R.        🔥 6 sem.│  ← avatar 64 (photo or initials tile) · name hSm · streak chip
│       @thomas_r                 │  ← caption c.t3
│       Bio sur 2 lignes max…     │  ← body c.t2
│       🔗 lien.fr                │  ← caption link (optional)
│ [ Modifier le profil ] [ ↗ ]    │  ← Button secondary sm 36 · IconButton share 44
└─────────────────────────────────┘
┌─────────────────────────────────┐
│  248        12,4 t      1 h 03  │  ← 3 counters: numLg + micro caps under (Séances · Volume total · Durée moyenne)
│  Séances    Volume      Moyenne │
└─────────────────────────────────┘
 [📅 Calendrier] [🗂 Historique] [📏 Mesures] [🏆 Records]   ← horizontal scroll of Chips h 40 (icon + label)

  STATISTIQUES     ( 8S | 3M | 6M | 1A | Tout )   ← micro caps + PeriodControl (dashboard-wide)
  … Dashboard cards (see below) …
░░░░░░░░░ TAB BAR ░░░░░░░░░
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | IconButton ⚙ 44 | a11y Réglages (profile.settings) | `/settings` | — |
| Header | Avatar 64 | — | tap → edit profile | initials tile: 2 letters, background from `hashColor(username)` |
| Header | Name / username / bio / link | data (settings.displayName / username / bio / link) | link opens in-app browser | username empty → "Ajoute un pseudo" (profile.addUsername) |
| Header | Streak chip | `🔥 {{count}} sem.` (profile.streakWeeks) | tap → streak sheet (home.streakSheet, shared with Accueil) | 0 → chip hidden |
| Header | Button secondary sm | Modifier le profil (profile.edit.title) | `/profile/edit` | — |
| Header | IconButton share | a11y Partager mon profil (profile.share) | share sheet with text "{{name}} s'entraîne avec PRSET — {{workouts}} séances, {{volume}} soulevés" (profile.shareText) | no QR in V1 |
| Counters | Card | Séances (profile.counters.workouts) · Volume total (profile.counters.volume) · Durée moyenne (profile.counters.avgDuration) | `totals(db)`; tap Séances → history | volume in tonnes format |
| Shortcuts | Chips h 40 | Calendrier (profile.calendar) · Historique (profile.history) · Mesures (profile.measures) · Tous mes records (profile.records) | push routes `/profile/calendar`, `/profile/history`, `/body`, `/profile/records` | — |
| Dashboard | Section label + PeriodControl | Statistiques (profile.dashboard) | period persisted `settings.dashboardPeriod` (add) | — |

**States.** New user (0 workouts): counters show 0, dashboard replaced by one EmptyState "Commence une
séance pour voir tes stats" (dashboard.empty.title) + CTA "Démarrer une séance" (workout.startEmpty).
**Accessibility.** Avatar tap labelled "Modifier la photo de profil" (profile.edit.changePhoto).
Counters read as "248 séances".
**Spec refs.** `specs/06-profil-statistiques.md` §6.1; board "5.3 Dashboard statistiques" (header without followers).

---

## Edit profile · route `/profile/edit` · ticket T-053

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
  Annuler        Modifier le profil       [Enregistrer]
        (TR)  Changer la photo             ← avatar 96 centred + ghost sm link
  Pseudo *          [ thomas_r ]           ← Field, 3–20 [a-z0-9_], live validation caption
  Nom affiché       [ Thomas R. ]
  Bio               [ 150 caractères max… ]  ← multiline, counter "42/150" (common.charCount)
  Lien              [ https://… ]
  ────────────── PRIVÉ ──────────────      ← micro caps (profile.edit.privateSection) + caption "Jamais affiché." (profile.edit.privateHint)
  Sexe              ( Homme | Femme | Autre | — )   ← SegmentedControl (profile.edit.sex.*)
  Date de naissance [ 12/04/1994 ▾ ]       ← native date picker
```

| Element | Label FR (key) | Behaviour / validation |
|---|---|---|
| Title | Modifier le profil (profile.edit.title) | — |
| Avatar action | Changer la photo (profile.edit.changePhoto) · Prendre une photo (common.takePhoto) · Galerie (common.pickPhoto) · Retirer (common.removePhoto) | crop 1:1 (`allowsEditing`) |
| Field | Pseudo (profile.edit.username) — caption "3 à 20 caractères : minuscules, chiffres, _" (profile.edit.usernameHint) — error "Pseudo invalide" (profile.edit.usernameError) | lowercases input |
| Field | Nom affiché (profile.edit.displayName) | max 40 |
| Field | Bio (profile.edit.bio) | max 150 |
| Field | Lien (profile.edit.link) | URL validation soft |
| Segment | Sexe (profile.edit.sex.label): Homme (profile.edit.sex.m) · Femme (profile.edit.sex.f) · Autre (profile.edit.sex.other) · — (profile.edit.sex.unset) | private |
| Picker | Date de naissance (profile.edit.birthDate) | private, ≥ 16 y hint (profile.edit.birthDateHint) |
| Save | Enregistrer (common.save) | writes `useSettings`, toast "Profil enregistré" (profile.edit.toastSaved) |

**Spec refs.** `specs/06-profil-statistiques.md` §6.2 (without "compte privé").

---

## Dashboard 5.3 · section of the Profile tab · ticket T-054

All cards: `Card` padding 16, title `hSm`, subtitle caption `c.t3`, chart h 160 (donut 200), gap 12.
Long-press a card (300 ms, rigid haptic) → reorder mode (drag, `spring('reorder')`) with a "Masquer"
(dashboard.hideCard) eye toggle per card; "Terminé" (common.done) in the section header; layout in
`settings.dashboardLayout`. Hidden cards are listed in a "Cartes masquées" (dashboard.hiddenCards)
row at the bottom to restore them.

### 1 · Séances par semaine

```
┌─────────────────────────────────┐
│ Séances par semaine   Objectif 4 ▾│  ← title · Chip (tap → goal popover 1–7)
│ Moyenne : 3,8 / semaine          │  ← caption
│ [ BarChart h 160, dashed goal line, bars < goal dimmed (opacity .35) ] │
└─────────────────────────────────┘
```
Keys: dashboard.sessions.title · dashboard.sessions.goal (`Objectif {{n}}`) · dashboard.sessions.average
(`Moyenne : {{value}} / semaine`) · goal popover title "Objectif hebdo" (dashboard.sessions.goalTitle).
Tooltip: "{{count}} séances · semaine du {{date}}" (dashboard.tooltip.week).

### 2 · Durée d'entraînement

```
│ Durée d'entraînement    ( Par semaine | Par séance )  │  ← SegmentedControl sm
│ 4 h 32 cette semaine                                   │  ← caption (dashboard.duration.thisWeek)
│ [ BarChart h 160 ]                                     │
```
Keys: dashboard.duration.title · dashboard.duration.perWeek · dashboard.duration.perWorkout ·
dashboard.duration.thisWeek (`{{value}} cette semaine`) · tooltip value "4 h 32".

### 3 · Volume

```
│ Volume                           │
│ 12,4 t cette semaine             │  ← caption (dashboard.volume.thisWeek)
│ [ BarChart h 160 ]               │
```
Keys: dashboard.volume.title · dashboard.volume.thisWeek · subtitle "Échauffements exclus" (dashboard.volume.subtitle).

### 4 · Répétitions

Keys: dashboard.reps.title ("Répétitions") · dashboard.reps.thisWeek (`{{count}} reps cette semaine`).

### 5 · Répartition musculaire

```
│ Répartition       Séries de travail · 3M   │  ← title · caption (dashboard.split.subtitle)
│ ( Donut | Silhouette )                     │  ← SegmentedControl sm (dashboard.split.viewDonut / viewSilhouette)
│  [ Donut 200, thickness 18, % centre ]     │  legend rows: ● Pectoraux 26 % · 48 séries (dashboard.split.legendRow)
│  — or —  [ Silhouette heatmap front/back ] │  tap region → sheet: "Dos — 41 séries · Top 3 : Tirage vertical, Rowing barre, Tractions" (dashboard.split.regionTitle / regionTop)
│ Vue silhouette →                           │  ← ghost link when donut shown (dashboard.split.toSilhouette) / "Vue donut →" (dashboard.split.toDonut)
```
Groups: muscleGroups.* (Pectoraux, Dos, Épaules, Bras, Jambes, Abdos, Autre).

### 6 · Calendrier d'activité

```
│ Assiduité         20 dernières semaines │  ← title · caption (dashboard.calendar.subtitle) — heatmap view
│ [ WeekHeatmap 7 × 20, 5 intensity steps ]│
│ Voir le calendrier →                    │  ← link (dashboard.calendar.open) → /profile/calendar
```
Keys: dashboard.calendar.title ("Assiduité") · dashboard.calendar.subtitle (`{{weeks}} dernières semaines`) · dashboard.calendar.open.
Tooltip on a day: "{{date}} · {{count}} séance(s) · {{volume}}" (dashboard.tooltip.day_one/_other).

### 7 · Records récents

```
│ 🏆 Records récents            Tout voir │  ← title · link (common.seeAll) → /profile/records
│ Développé couché                        │  ← row h 56: exercise headline · kind caption · value num · delta chip success
│ 1RM estimé · aujourd'hui   104,5 kg +3,2 kg │
│ Squat  ·  Poids max · il y a 4 j   130 kg  +5 kg │
│ Tractions lestées · Reps @ +20 kg · il y a 6 j  8 reps  +1 │
```
Keys: dashboard.records.title · kinds: records.kind.maxWeight ("Poids max") · records.kind.e1rm ("1RM estimé")
· records.kind.sessionVolume ("Volume séance") · records.kind.repsAtWeight (`Reps @ {{weight}}`) · delta
`+{{value}}` (records.delta). Empty: "Bats ton premier record" (dashboard.records.empty). 10 rows max.

### 8 · Poids corporel

```
│ Poids corporel                     [＋]   │  ← title · IconButton 44 → measurement entry sheet (T-060, kind weight)
│ 78,4 kg · −0,8 kg sur 30 j                │  ← caption (dashboard.weight.current / dashboard.weight.delta30)
│ [ LineChart: daily points dimmed, MA7 solid, goal dashed ] │
│ Objectif : 76 kg                          │  ← caption when set (dashboard.weight.goal)
```
Empty: "Ajoute ta première pesée" (dashboard.weight.empty) + the ＋.

**Accessibility.** Every chart card exposes `accessibilityLabel` = title + current value sentence.
Reorder mode announced. Font scale 1.3: legends wrap below the donut.
**Spec refs.** `specs/06-profil-statistiques.md` §6.3, `specs/11-design-system.md` §11.9, board "5.3 Dashboard statistiques", "Registre clair · 5.3".

---

## Calendar · route `/profile/calendar` · ticket T-055

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
  ‹  Calendrier (type.title)          [Aujourd'hui]   ← ghost sm → scroll to current month
  Août 2026                    12 séances · 96,4 t    ← month header hSm + caption (calendar.monthSummary)
  L  M  M  J  V  S  D                                  ← micro caps (weekStart order)
           1  2  3  4  5
  6  7  8  9 10 11 12    ← day cell 44: number + dot 6–12 pt sized by volume (5 steps), today ringed c.edge
  …
  Juillet 2026 …                                      ← months stacked, vertical infinite scroll upward
▓▓▓ Enregistrer une séance passée ▓▓▓                 ← sticky footer Button secondary md 44
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Title | Calendrier (profile.calendar) | — |
| Ghost sm | Aujourd'hui (common.today) | scroll to current month |
| Month header | `{{month}}` + `{{count}} séances · {{volume}}` (calendar.monthSummary) | — |
| Day cell | number + dot | tap → Day sheet |
| Footer | Enregistrer une séance passée (calendar.logPast) | date picker (default today) → `startWorkout({ startedAt })` in edit-like mode (T-024) |

**Day sheet** (`DaySheet`, 'auto'): title "mardi 10 août" (date-fns "EEEE d MMMM"), rows = compact workout
cards (history card below) or "Aucune séance ce jour" (calendar.emptyDay) + "Enregistrer une séance ce
jour" (calendar.logThisDay).

**States.** No workout ever: grid still shown, hint caption "Tes jours d'entraînement apparaîtront ici"
(calendar.emptyHint).
**Accessibility.** Day cell label "10 août, 1 séance, 8 542 kilos"; empty day "10 août, aucune séance".
**Spec refs.** `specs/06-profil-statistiques.md` §6.4.

---

## History · route `/profile/history` · ticket T-055

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
  ‹  Historique (type.title)
┌─────────────────────────────────┐
│ 🔍 Rechercher une séance     ✕  │  ← Field h 44
└─────────────────────────────────┘
 [Routine : toutes ▾]                ← Chip → sheet listing routines (+ "Sans routine")
  AOÛT 2026 — 12 séances · 96 400 kg  ← sticky month header micro caps (history.monthHeader)
┌─────────────────────────────────┐
│ Push A                 mar. 10  │  ← compact card h 72: title headline · date caption right
│ 1 h 12 · 12 450 kg · 🏆 2        │  ← caption chips inline (workout.summary.duration/volume + 🏆 count)
└─────────────────────────────────┘
… infinite scroll (`historyByMonth` / `listWorkouts` paginated 20), footer spinner
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Title | Historique (profile.history) | — |
| Search | Rechercher une séance (history.searchPlaceholder) | title contains (case/accent-insensitive via `normalize`) |
| Chip | Routine : toutes (history.filterAll) · Routine : {{title}} (history.filterRoutine) · Sans routine (history.filterNone) | `listWorkouts({ routineId })` |
| Month header | `{{month}} — {{count}} séances · {{volume}}` (history.monthHeader) | sticky |
| Card | title · date · `{{duration}} · {{volume}} · 🏆 {{prs}}` | tap → `/workout/[id]`; swipe left → Supprimer (ConfirmDialog workout.confirmDelete.*) |
| Empty | Aucune séance trouvée (history.empty) / for search: `Rien pour « {{query}} »` (history.emptySearch) | — |

**Spec refs.** `specs/06-profil-statistiques.md` §6.5.

---

## All records · route `/profile/records` · ticket T-056

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
  ‹  Tous mes records (type.title)
 [Exercice : tous ▾]  [Type : tous ▾]        ← 2 Chips → sheets (exercise picker single-select · kind toggle group)
┌─────────────────────────────────┐
│ Développé couché         104,5 kg│  ← row h 64: exercise headline · value num right
│ 1RM estimé · 10 août     +3,2 kg │  ← caption kind · date · delta chip
└─────────────────────────────────┘
… sorted by achievedAt desc (`listRecords`), paginated 50
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Title | Tous mes records (profile.records) | — |
| Chip | Exercice : tous (records.filterExerciseAll) / `Exercice : {{name}}` (records.filterExercise) | exercise picker sheet (search) |
| Chip | Type : tous (records.filterKindAll) / kind label (records.kind.*) | toggle group single |
| Row | kind (records.kind.*) · date · delta (records.delta) | tap → `/workout/[id]` (highlights the set) |
| Empty | Pas encore de record — chaque série validée peut en être un. (records.empty) | — |

**Spec refs.** `specs/06-profil-statistiques.md` §6.3 §7, `specs/05-exercices.md` §5.2 d.
