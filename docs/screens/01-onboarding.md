# Onboarding — screen specs

> Written wireframes in the style of `specs/13-maquettes-logger.md`: viewport 390 × 844, 4-pt grid,
> screen margins 16, sizes in pt from `src/theme/tokens.ts`. Legend: `░` translucent chrome · `▓` solid
> surface / primary button · `◉` primary action · `═` hairline · `[ ]` button · `( )` toggle/segment ·
> `…` truncation. Labels are the FRENCH strings with their i18n key, e.g. `Commencer (onboarding.start)`.
>
> Adapted from `specs/01-onboarding-auth.md` per `docs/ARCHITECTURE.md` §7: **no auth**. Screens 0.3–0.6
> of the spec (auth hub, e-mail sign-up, login, password) do not exist. Google appears once, as an
> optional backup, at the end. Everything works offline except Google Sign-In and the CSV file picker.
> State: `useSettings.onboardingStep` ('intro' | 'profile' | 'questionnaire:1'…'questionnaire:4' |
> 'permissions' | 'import' | 'backup' | 'done') is written at every step so a killed app resumes there.
> Back (‹ or system gesture) always goes to the previous step; nothing is lost.

Common chrome for every onboarding screen (except splash and intro):

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  app bar 56, translucent (c.chrome)
 ‹ (IconButton 44)     ÉTAPE 2 / 4     (type.micro, c.t3) — only on questionnaire
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar left | IconButton 44 chevron-left | — (a11y `common.back`) | previous step (`router.back()`), state kept | hidden on the first step (intro) |
| App bar centre | Text micro | ÉTAPE {{step}} / {{total}} (onboarding.stepOf) | — | questionnaire only |
| Bottom dock | primary Button lg 56 + ghost Button md 44 | see each screen | dock is `position: absolute`, bottom inset + 16, 16 margins, gap 8 | keyboard pushes the dock up (`KeyboardAvoidingView`) |

---

## 0.1 Splash gate · route `/` · ticket T-070

**Purpose.** Decide where to go in < 1 s. **Entry.** App launch, cold or from a deep link. **Exit.** Automatic.

```
▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  canvas c.bg (black), splash image from app.json
              PRSET                    wordmark (type.display 48, c.t1), centred
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Centre | wordmark | PRSET (app.name) | `useDbMigrations` gate then: `onboardingDone` → `/(tabs)/workout` (or the deep link) ; else → `/onboarding/<onboardingStep>` (default `intro`) | DB error → the error card of `_layout.tsx` (`db.unavailable`) |

**States.** Never shows a spinner: the native splash stays until the redirect is decided. **Accessibility.** Nothing focusable. **Spec refs.** 01 §0.1.

---

## 0.2 Intro · route `/onboarding/intro` · ticket T-070

**Purpose.** Three promises in 3 swipes, then start. **Entry.** Splash (first launch). **Exit.** Commencer → profile; "J'ai déjà une sauvegarde" → backup (restore mode).

```
                                       top inset + 24
┌─────────────────────────────────┐
│                                 │
│      [ mock illustration ]      │  ← 358 × 360, Card level 1, radius 16 ; slide 1 = SetRow mock
│                                 │     (three rows, one validated green) · slide 2 = 1RM curve mock
│                                 │     (LineChart static) · slide 3 = phone + Drive/CSV icons
└─────────────────────────────────┘
   Ton carnet d'entraînement,        type.hLg 36, c.t1, left, balance
   en 2 taps.
   Chaque série validée en un geste, type.body, c.t2, 2 lines max
   même sans réseau.

           ● ○ ○                     pagination dots 8 pt, gap 8, active c.t1 / others c.t4

┌─────────────────────────────────┐
│ ◉  Commencer                    │  primary lg 56
└─────────────────────────────────┘
   J'ai déjà une sauvegarde          ghost md 44 (link style)
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Pager | horizontal `FlatList` paging, 3 slides | slide titles (onboarding.slide1 / slide2 / slide3), bodies (onboarding.slide1Body / slide2Body / slide3Body) | swipe or tap right half = next; dots update; spring('ui') | reduced motion: no parallax |
| Dots | 3 dots | — (a11y `onboarding.slideOf`) | tap a dot = go to slide | — |
| Dock | primary Button lg | Commencer (onboarding.start) | `onboardingStep = 'profile'` → `/onboarding/profile` | on slide 3 the label becomes the same (never "Suivant") |
| Dock | ghost Button md | J'ai déjà une sauvegarde (onboarding.haveAccount) | → `/onboarding/backup?mode=restore` | — |

**States.** No loading. **Accessibility.** Each slide is one `accessible` group "Diapositive 1 sur 3 : …"; dots have labels. **Spec refs.** 01 §0.2, board "0.2 Intro — slide 1 / 3".

---

## 0.3 Profile · route `/onboarding/profile` · ticket T-070

**Purpose.** A name for the journal and share cards. Local only, no availability check. **Entry.** Intro. **Exit.** Continuer → questionnaire step 1.

```
░ ‹                                   app bar 56
   Comment on t'appelle ?             type.h 24
   Uniquement sur ton téléphone.      type.caption, c.t3

          ┌────────┐
          │  T R   │                  avatar tile 96, radius 999, initials type.h on a colour derived
          └────────┘                  from the username (hash → hue), or the chosen photo
        Ajouter une photo             ghost sm 36 (link)

   PSEUDO                             type.micro c.t3
   ┌───────────────────────────────┐
   │ @ thomas_r                    │  Field h 48, radius 12, c.s1, prefix "@" in c.t4
   └───────────────────────────────┘
   3–20 caractères, lettres, chiffres, _   type.caption c.t4 (turns c.fail with the error text)

   NOM AFFICHÉ (OPTIONNEL)
   ┌───────────────────────────────┐
   │ Thomas R.                     │  Field h 48
   └───────────────────────────────┘

┌─────────────────────────────────┐
│ ◉  Continuer                    │  primary lg 56 — disabled until the username is valid
└─────────────────────────────────┘
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Title | Text h / caption | Comment on t'appelle ? (onboarding.profile.title) · Uniquement sur ton téléphone. (onboarding.profile.subtitle) | — | — |
| Avatar | Pressable 96 | — (a11y onboarding.profile.avatarA11y) | opens `ImagePicker` (gallery, 1:1 crop) → `settings.avatarUri` | initials fallback from username (first 2 chars) |
| Avatar | ghost Button sm | Ajouter une photo (onboarding.profile.addPhoto) / Changer la photo (onboarding.profile.changePhoto) | same as above | label switches once a photo exists |
| Field 1 | Field, `autoCapitalize="none"`, maxLength 20 | Pseudo (onboarding.profile.username) placeholder (onboarding.profile.usernamePlaceholder) | lowercases as you type, strips invalid chars | hint (onboarding.profile.usernameHint); error (onboarding.profile.usernameError) when < 3 chars on blur |
| Field 2 | Field, maxLength 40 | Nom affiché (optionnel) (onboarding.profile.displayName) | — | — |
| Dock | primary Button lg | Continuer (common.continue) | saves `username`, `displayName`, `onboardingStep = 'questionnaire:1'` → `/onboarding/questionnaire?step=1` | disabled while invalid |

**States.** Offline: identical. **Accessibility.** Fields labelled by their micro labels (`@rn-primitives/label`). **Spec refs.** 01 §0.7 (adapted: no uniqueness check).

---

## 0.4 Questionnaire · route `/onboarding/questionnaire?step=1..4` · ticket T-070

**Purpose.** Four answers that shape the app: units, level, goals, weekly target. Steps 2–3 are skippable, 1 and 4 are not (defaults exist). **Entry.** Profile. **Exit.** Continuer on step 4 → permissions.

Common layout:

```
░ ‹              ÉTAPE 1 / 4          app bar
   ▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░      progress bar h 4, radius 2, c.t1 on c.s1, width = step/4

   Tes unités                         type.h 24
   Tu pourras les changer dans les    type.caption c.t3
   Réglages.

   [ options — see each step ]

┌─────────────────────────────────┐
│ ◉  Continuer                    │  primary lg 56
└─────────────────────────────────┘
   Passer                             ghost md 44 — steps 2 and 3 only
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Progress | bar | — (a11y onboarding.stepOf) | animates width with spring('ui') | — |
| Dock | primary Button lg | Continuer (common.continue) | saves the step's answer(s), `onboardingStep = 'questionnaire:n+1'` or `'permissions'` | never disabled (defaults pre-selected) |
| Dock | ghost Button md | Passer (common.skip) | saves nothing, goes to next step | steps 2, 3 only |

### Step 1 · Unités (required)

```
   POIDS                              type.micro
   ( kg │ lb )                        SegmentedControl h 36, full width
   DISTANCE
   ( km │ mi )
   MENSURATIONS
   ( cm │ in )
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Segmented ×3 | Poids (onboarding.q.units.weight) kg/lb (units.kg / units.lb) · Distance (onboarding.q.units.distance) km/mi (units.km / units.mi) · Mensurations (onboarding.q.units.length) cm/in (units.cm / units.in) | pre-selected from the device locale (`en-US` → lb/mi/in, else kg/km/cm); writes `weightUnit`, `distanceUnit`, `lengthUnit` |

### Step 2 · Expérience (skippable)

```
   ┌─────────────────────────────┐
   │ Débutant                    │  option Card h 64, radius 16, hairline; selected = border c.edge
   │ Je remplace le carnet papier│  headline + caption c.t3
   └─────────────────────────────┘
   ┌ Intermédiaire … ┐  ┌ Avancé … ┐  (stacked, gap 12)
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Option Card ×3 (radio) | Débutant (onboarding.q.experience.beginner) / Intermédiaire (…intermediate) / Avancé (…advanced) + captions (…beginnerHint / intermediateHint / advancedHint) | single select → `experience`; `@rn-primitives/radio-group` |

### Step 3 · Objectifs (skippable, multi)

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Chip ×4 (wrap, gap 8) | Prendre du muscle (onboarding.q.goals.muscle) · Force (…strength) · Perte de gras (…fatLoss) · Forme générale (…fitness) | multi select → `goals[]`; selection haptic |

### Step 4 · Fréquence cible (required) — board "0.8 Questionnaire — fréquence cible (4 / 4)"

```
   Combien de séances par semaine ?   type.h
        [ − ]     4     [ + ]         Stepper: buttons 48, value type.numXl 48 tabular
        séances par semaine           type.caption c.t3

   APERÇU DE TON GRAPHIQUE            type.micro
   ┌─────────────────────────────┐
   │ ▂ ▅ ▇ ▅ ▂ ▇ ▇ ▅ ---------- │  BarChart preview 358 × 120: 8 fake weeks, dashed goal line at
   └─────────────────────────────┘  the chosen value, bars below goal at 40 % opacity (updates live)
   Ligne pointillée = ton objectif.  type.caption c.t3
   Barres sous l'objectif atténuées.
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Title | Combien de séances par semaine ? (onboarding.q.frequency.title) | — |
| Stepper 1…7 | value + unit (onboarding.q.frequency.unit_one / _other) | default 3; − disabled at 1, + at 7; selection haptic each tick → `weeklyGoal` |
| Preview | BarChart static data | (onboarding.q.frequency.previewTitle), legend (onboarding.q.frequency.previewLegend) | re-renders on each tick with spring('snappy') |

**States.** None. **Accessibility.** Stepper announces "Objectif : 4 séances par semaine". **Spec refs.** 01 §0.8, 06 §6.3 (1), board "0.8".

---

## 0.5 Permissions · route `/onboarding/permissions` · ticket T-070 (+ T-005 API)

**Purpose.** Explain before the system prompt (spec 01 §0.9). **Entry.** Questionnaire step 4. **Exit.** Either button → import.

```
░ ‹
              🔔                        icon 64 (SVG bell) in a 96 circle c.s1
   Reste dans le rythme               type.h, centred
   Pour tes rappels d'entraînement    type.body c.t2, centred, 4 lines max
   et la fin du timer de repos, même
   quand l'app est fermée.
   Tu peux changer d'avis dans les    type.caption c.t3
   Réglages.

┌─────────────────────────────────┐
│ ◉  Activer les notifications    │  primary lg
└─────────────────────────────────┘
   Plus tard                          ghost md
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Body | Text h / body / caption | Reste dans le rythme (onboarding.permissions.title) · body (onboarding.permissions.body) · Tu peux changer d'avis dans les Réglages. (onboarding.permissions.later) | — | — |
| Dock | primary Button lg | Activer les notifications (onboarding.permissions.enable) | `requestNotificationPermission()` (T-005) → whatever the answer, `onboardingStep = 'import'` → `/onboarding/import` | while the system prompt is up the button shows a spinner |
| Dock | ghost Button md | Plus tard (common.later) | → `/onboarding/import` without prompting | — |

**States.** Permission previously denied at OS level: the primary button opens app settings (`Linking.openSettings()`), label (onboarding.permissions.openSettings). **Spec refs.** 01 §0.9. Health permission is NOT asked here (V1.1, T-113).

---

## 0.6 Import question · route `/onboarding/import` · ticket T-070 (flow in T-071)

**Purpose.** Migration hook for Hevy / Strong users. **Entry.** Permissions. **Exit.** A source → `/import?source=hevy|strong&from=onboarding` ; "Non" → backup.

```
░ ‹
   Tu utilises déjà Hevy ou Strong ?   type.h
   Ton historique complet te suit.     type.caption c.t3

   ┌─────────────────────────────┐
   │ [logo]  Hevy            ›   │  option Card h 64
   └─────────────────────────────┘
   ┌─────────────────────────────┐
   │ [logo]  Strong          ›   │
   └─────────────────────────────┘
   ┌─────────────────────────────┐
   │ Non, je pars de zéro    ›   │  option Card h 56, c.s1, caption weight
   └─────────────────────────────┘
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Title | Text h / caption | (onboarding.import.title) · (onboarding.import.subtitle) | — | — |
| Option 1 | Card Pressable | Hevy (onboarding.import.hevy) | → `/import?source=hevy&from=onboarding` | no logos if brand assets are unavailable: text only |
| Option 2 | Card Pressable | Strong (onboarding.import.strong) | → `/import?source=strong&from=onboarding` | — |
| Option 3 | Card Pressable | Non, je pars de zéro (onboarding.import.none) | `onboardingStep = 'backup'` → `/onboarding/backup` | — |

**States.** Offline: the options still open the file picker (parsing is local). **Spec refs.** 01 §0.10.

---

## 0.7 Backup proposal · route `/onboarding/backup` (`?mode=restore` from the intro link) · ticket T-070 (Google API T-080, restore T-082)

**Purpose.** Offer "save and sync to *your* Drive"; skippable; never framed as an account. **Entry.** Import question, or intro ("J'ai déjà une sauvegarde"). **Exit.** Plus tard / Continuer → done.

Mode `propose` (default):

```
░ ‹
              ☁︎                        icon 64 (drive/cloud SVG) in a 96 circle
   Sauvegarder sur Google Drive ?     type.h centred
   Tes données restent sur ton        type.body c.t2 centred
   téléphone. Une copie part dans
   ton propre Drive, invisible pour
   nous, pour ne jamais rien perdre
   et retrouver tes séances sur un
   nouveau téléphone.

   [ G  Continuer avec Google ]       Google-branded button 56 (white surface, Google "G", per
                                      Google Sign-In branding guidelines; NOT restyled)
   Plus tard                          ghost md
   Pas de compte PRSET. Google sert   type.caption c.t4 centred, 2 lines
   uniquement à atteindre ton Drive.
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Body | Text h / body / caption | (onboarding.backup.title) · (onboarding.backup.body) · (onboarding.backup.footnote) | — | — |
| Dock | Google button | Continuer avec Google (onboarding.backup.google) | `signIn()` (T-080) → success: `syncEnabled = true`, run first `sync()` in background (T-082), toast (onboarding.backup.enabledToast) → `/onboarding/done` | cancelled: stay; error: toast `common.error`; offline: button disabled + caption (common.offlineHint) |
| Dock | ghost Button md | Plus tard (common.later) | `onboardingStep = 'done'` → `/onboarding/done` | — |

Mode `restore` (from the intro link — `onboardingStep` is not advanced until a choice is made):

```
   Retrouver ma sauvegarde             type.h
   Connecte le compte Google qui       type.body
   contient ta sauvegarde PRSET.
   [ G  Continuer avec Google ]
   ─── after sign-in ───
   ┌─────────────────────────────┐
   │ ☁︎ Sauvegarde du 12 août     │  Card level 1: date (type.headline), "214 séances · 3,2 Mo" (caption)
   └─────────────────────────────┘
   [ ◉ Restaurer ]                     primary lg
   Repartir de zéro                    ghost md
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Title | Text h / body | (onboarding.restore.title) · (onboarding.restore.body) | — | — |
| Found card | Card | Sauvegarde du {{date}} (onboarding.restore.found) · {{count}} séances · {{size}} (onboarding.restore.foundMeta) | — | shown after `findBackupFile()` succeeds |
| Dock | primary Button lg | Restaurer (onboarding.restore.restore) | `restoreFromDrive()` (T-082) with a progress sheet (onboarding.restore.progress) → on success settings come from the backup, `onboardingDone = true`, → `/(tabs)/workout`; toast (onboarding.restore.doneToast) | button shows spinner; errors → toast (onboarding.restore.error) + retry |
| Dock | ghost Button md | Repartir de zéro (onboarding.restore.fresh) | keeps the Google link (`syncEnabled = true`) but starts the normal flow at `/onboarding/profile` | — |
| Not found | EmptyState | Aucune sauvegarde sur ce compte (onboarding.restore.notFoundTitle) · body (onboarding.restore.notFoundBody) · CTA Continuer sans sauvegarde (onboarding.restore.continueWithout) | → `/onboarding/profile` | — |

**States.** Offline in restore mode: EmptyState (common.offline) with retry. **Accessibility.** Google button a11y label = its text. **Spec refs.** ARCHITECTURE §5, §7; STACK §0.

---

## 0.8 Done · route `/onboarding/done` · ticket T-070

**Purpose.** Close the loop with two doors. **Entry.** Backup step. **Exit.** Either CTA; `onboardingDone = true` is written on mount.

```
              💪                        emoji 64 (or the gold disc from tokens.GOLD, 96) with the pink
                                       glow nappe (GLOW.pink → transparent) behind, 320 tall
   C'est parti 💪                      type.hLg centred
   Ta première séance prend moins      type.body c.t2 centred
   d'une minute.

┌─────────────────────────────────┐
│ ◉  Commencer une séance         │  primary lg
└─────────────────────────────────┘
   Explorer les programmes            ghost md
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Body | Text hLg / body | C'est parti 💪 (onboarding.letsGo) · (onboarding.done.body) | — | reduced motion: no glow animation |
| Dock | primary Button lg | Commencer une séance (onboarding.done.startWorkout) | `router.replace('/(tabs)/workout')` | — |
| Dock | ghost Button md | Explorer les programmes (onboarding.done.explorePrograms) | `router.replace('/(tabs)/routines')` then push `/routine/programs` | — |

**Spec refs.** 01 §0.11.

---

## Transverse rules (spec 01 "Règles transverses", adapted)

- Every step writes `onboardingStep` before navigating; the splash gate resumes there.
- Back is always possible; answers already given are pre-filled when coming back.
- The whole flow is usable with VoiceOver: one heading per screen (`accessibilityRole="header"`), dock buttons last in focus order.
- Font scale 1.3: titles wrap, dock stays visible (scroll view above it), option cards grow in height.
- No analytics events (spec 01 lists some; ARCHITECTURE: no analytics).
