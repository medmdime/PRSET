# Support · Import CSV · Restauration Drive · Permissions · Copy générique — screen specs

> Same conventions as `docs/screens/_TEMPLATE.md` (390 × 844, tokens, FRENCH labels + i18n key).

Screens: U1 Soutenir PRSET (+ U1b état remercié, U1c carte Accueil) · I1 Choix de la source · I2
Tutoriel d'export · I3 Analyse & aperçu · I4 Association des exercices · I5 Import en cours · R1
Restaurer depuis Drive · P1/P2 Écrans d'explication de permission · G Copy générique (toasts,
dialogues, états vides, bandeau hors ligne, erreurs).

---

## U1 · Soutenir PRSET · route `/settings/support` · ticket T-091

**Purpose.** Let a happy user support the project once, at the level they choose. Nothing is unlocked.
**Entry points.** Réglages row, À propos row, Accueil card (U1c). **Exit.** ✕ always visible (never blocking).

```
▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  black + GLOW.pink / periwinkle nappe (surface only), 260 h
  ✕ (IconButton 44, top-left, safe area)
            PRSET (wordmark 28, t1)
       Soutenir PRSET (type.h, t1, centred)
  PRSET est gratuit, sans publicité et open source. Si
  l'app t'aide, choisis le soutien qui te convient : il
  paie les licences des GIF, les comptes développeur et
  le temps de développement. (bodySm t2, centred, 65 ch)
▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
   CHOISIS TON SOUTIEN (micro t3, 24 top)
┌──────────┐ ┌──────────┐ ┌──────────┐   3 cards, gap 8, h 120, r16, lvl1 ; selected = border 2 c.edge
│ ☕       │ │ 🍽️       │ │ 🏋️       │   emoji 24
│ Petit    │ │ Moyen    │ │ Grand    │   headline t1
│ 4,99 €   │ │ 9,99 €   │ │ 19,99 €  │   numLg t1 (price from store; static fallback)
│ Un café  │ │ Un déj.  │ │ Un mois  │   caption t3 hint
└──────────┘ └──────────┘ └──────────┘   medium pre-selected
┌───────────────────────────────────────┐
│ ◉ Soutenir — 9,99 €                   │  primary lg 56
└───────────────────────────────────────┘
   Paiement unique, sans abonnement. (caption t3 centred)
   [ Restaurer mes achats ] ghost sm      ·      Ou sur Buy Me a Coffee ↗ (link caption, platform flag)
```

| Zone | Element | Label FR (key) | Behaviour | States |
|---|---|---|---|---|
| Header | ✕ | `common.close` | back | — |
| Header | title / body | `support.title` / `support.body` | — | — |
| Tiers | 3 cards | `support.small/medium/large` · hints `support.smallHint` « Un café » / `support.mediumHint` « Un déjeuner » / `support.largeHint` « Un mois de serveurs » · prices from `loadTiers()` | tap selects (selection haptic) | keys missing / offline → static prices `support.priceFallback.*` + caption `support.unavailable` « Bientôt disponible », CTA disabled |
| CTA | primary lg | `support.cta` « Soutenir — {{price}} » | `support(tier)` → U1b ; cancelled → nothing ; error → toast `common.error` | loading spinner inside the button |
| Footer | caption | `support.oneTime` | — | — |
| Footer | ghost sm | `support.restore` | `restore()` → toast `support.restored` « Achats restaurés » / `support.nothingToRestore` « Aucun achat à restaurer » | — |
| Footer | link | `support.bmc` | `WebBrowser.openBrowserAsync(EXPO_PUBLIC_BMC_URL)` | hidden when `SHOW_EXTERNAL_DONATION_LINK[platform]` is false |

### U1b · État remercié (same route, when `supporterSince != null`)

```
   (gold disc GOLD 96, slam spring('slam') on arrival, haptics.success same frame)
        Merci ! Tu fais vivre PRSET. (type.h centred)     support.thanks
        Soutien depuis le 2 sept. 2026 (caption t3)       support.since
        Grand soutien 🏋️ (caption t3)                    support.tierLabel « {{tier}} »
   [ Soutenir à nouveau ] ghost md                        support.again → reveals the tier cards below
   [ Restaurer mes achats ] ghost sm
```

### U1c · Carte Accueil (component `SupportCard`, mounted by T-050 after the 3rd workout card)

```
┌─ Card lvl1 ───────────────────────────────────────┐
│ 💛 PRSET te plaît ? (headline)                     │
│ L'app restera gratuite et sans pub. Un coup de     │
│ pouce aide à la maintenir. (bodySm t2)             │
│ [ Soutenir ] primary sm     Pas maintenant (ghost) │
└────────────────────────────────────────────────────┘
```
Keys `support.cardTitle`, `support.cardBody`, `support.cardCta`, `support.cardDismiss`. Shown only when
`workouts ≥ 10 && supporterSince == null && (dismissedAt == null || > 30 d)`. Never in logger/summary/celebration/onboarding/settings.

**Accessibility.** Cards are radio buttons (`accessibilityRole="radio"`, `checked`). Reduced motion → no slam.
**Spec refs.** `tickets/T-091-support-screen.md`; `specs/10-freemium-paywall.md` §10.4 (anatomy only).

---

## I1 · Importer — choix de la source · route `/import` · ticket T-071

**Entry points.** Onboarding 0.10 (« Tu utilises déjà Hevy ou Strong ? »), Réglages › Données. **Exit.** ‹ / « Non, je pars de zéro » (onboarding only).

```
░░░  ‹   Importer mes données
   Tu utilises déjà Hevy ou Strong ? (type.h)
   Ton historique complet vient avec toi : séances, séries, records. (bodySm t2)
┌───────────────────────────────────────┐
│ [logo] Hevy                         › │  row 64, logo 32 (monochrome glyph, not the trademark colours)
│ [logo] Strong                       › │
│ 📄 Un fichier CSV PRSET / autre     › │  → file picker directly (I3)
└───────────────────────────────────────┘
   [ Non, je pars de zéro ] ghost md   (onboarding only → next step)
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| title / body | `import.sourceTitle` / `import.sourceBody` | — |
| rows | `import.sources.hevy` « Hevy » · `import.sources.strong` « Strong » · `import.sources.file` « Un fichier CSV PRSET / autre » | → I2 (hevy/strong) or I3 (file) |
| skip | `import.startFresh` « Non, je pars de zéro » | onboarding: next step |

---

## I2 · Tutoriel d'export · route `/import?source=hevy|strong` · ticket T-071

```
░░░  ‹   Importer depuis Hevy (import.title {{source}})
   Exporte d'abord tes données depuis Hevy : (hSm)
   ① Ouvre Hevy › Profil › ⚙️ Réglages          (numbered steps, body t1, number pill 24 lvl2)
   ② « Exporter les données » (Export Data)
   ③ Choisis l'e-mail ou « Enregistrer dans Fichiers »
   ④ Reviens ici et choisis le fichier .csv
   Rien n'est écrit avant ta confirmation. (caption t3)
┌───────────────────────────────────────┐
│ ◉ Choisir le fichier CSV               │  primary lg 56 → expo-document-picker (text/csv, */*)
└───────────────────────────────────────┘
```

| Element | Label FR (key) |
|---|---|
| step title | `import.tutorial.title` « Exporte d'abord tes données depuis {{source}} : » |
| Hevy steps | `import.tutorial.hevy.step1…step4` |
| Strong steps | `import.tutorial.strong.step1…step4` (Strong › Réglages › Exporter les données › Fichier CSV) |
| caption | `import.nothingWritten` « Rien n'est écrit avant ta confirmation. » |
| CTA | `import.pickFile` « Choisir le fichier CSV » |

---

## I3 · Analyse & aperçu · same route, state machine · ticket T-071

```
── PARSING ────────────────────────────────────────────────
   ⟳ Analyse de hevy-export.csv… (hSm)  progress bar 4 pt (Progress primitive) · « 1 240 lignes »
── PREVIEW (board « 0.10 · Import — aperçu & mapping ») ───
   Ton historique est prêt à bouger. (type.h)
   Fichier hevy-export.csv analysé. Rien n'est écrit avant ta confirmation. (bodySm t2)
┌────────────┐ ┌────────────┐ ┌────────────┐   3 stat tiles, numLg + micro
│ 214        │ │ 46         │ │ 3          │
│ SÉANCES    │ │ EXERCICES  │ │ À ASSOCIER │   « À associer » tile tinted warm when > 0
│            │ │ RECONNUS   │ │            │
└────────────┘ └────────────┘ └────────────┘
   Du 12 mars 2024 au 30 août 2026 · 4 812 séries (caption t3)
   12 séances déjà présentes seront ignorées. (caption t3, only if duplicates)
┌───────────────────────────────────────┐
│ ◉ Associer 3 exercices                 │  primary lg → I4 (when toMap > 0)
│ ◉ Importer 214 séances                 │  primary lg (when toMap == 0) → I5
└───────────────────────────────────────┘
   [ Choisir un autre fichier ] ghost sm
── ERROR ──────────────────────────────────────────────────
   EmptyState ⚠ « Fichier non reconnu » + body + [ Choisir un autre fichier ]
```

| Element | Label FR (key) |
|---|---|
| parsing | `import.parsing` « Analyse de {{file}}… » · `import.rows` « {{count}} lignes » |
| preview | `import.ready` · `import.fileAnalysed` « Fichier {{file}} analysé. Rien n'est écrit avant ta confirmation. » |
| tiles | `import.stats.workouts` « Séances » · `import.stats.recognised` « Exercices reconnus » · `import.stats.toMap` « À associer » |
| range | `import.range` « Du {{from}} au {{to}} · {{sets}} séries » · `import.duplicates_one/_other` « {{count}} séance(s) déjà présente(s) seront ignorées. » |
| CTAs | `import.mapCta_one/_other` « Associer {{count}} exercice(s) » · `import.import` « Importer {{count}} séances » · `import.otherFile` « Choisir un autre fichier » |
| error | `import.errorTitle` « Fichier non reconnu » · `import.errorBody` « Vérifie que c'est bien l'export CSV de {{source}}. » |

---

## I4 · Association des exercices · route `/import/mapping` · ticket T-071

```
░░░  ‹   Associer les exercices        3 restants (caption t3)
   On propose une correspondance ; tu valides ou tu crées un exercice perso. (bodySm t2)
┌─ Card lvl1 ───────────────────────────────────────────────┐
│ Bench Press (Barbell)   (headline t1, foreign name)        │
│   → Développé couché ?  (body, suggestion, success tick ✓) │  ← top suggestion pre-selected
│   Développé couché haltères · Développé incliné  (2 more chips, sm)
│ [ Choisir un exercice ] sm secondary   [ Créer comme perso ] sm ghost │
└───────────────────────────────────────────────────────────┘
┌─ Card ────────────────────────────────────────────────────┐
│ Hip Thrust (Smith Machine)                                 │
│   → Hip thrust ?                                           │
│ …                                                          │
└───────────────────────────────────────────────────────────┘
┌─ Card ────────────────────────────────────────────────────┐
│ Cable Woodchopper                                          │
│   Aucune correspondance sûre (t3)                          │
│ [ Choisir un exercice ]   [ Créer comme perso ]            │
└───────────────────────────────────────────────────────────┘
┌───────────────────────────────────────┐
│ ◉ Importer 214 séances                 │  primary lg, sticky bottom, enabled when every row is resolved
└───────────────────────────────────────┘
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| counter | `import.mapping.remaining_one/_other` « {{count}} restant(s) » | — |
| hint | `import.mapping.hint` | — |
| suggestion line | `import.mapping.suggestion` « → {{name}} ? » · `import.mapping.noMatch` « Aucune correspondance sûre » | tap = accept (✓) |
| chips | top-3 from `searchIndex` | tap = choose |
| Choose | `import.mapping.choose` « Choisir un exercice » | opens the exercise picker (T-013) in single-select mode |
| Create | `import.mapping.create` « Créer comme perso » | creates a custom exercise (name = foreign name, measure type guessed from columns, muscle « autre » → editable later) |
| CTA | `import.import` | → I5 ; mappings saved in `imports.mappings` |

---

## I5 · Import en cours / terminé · ticket T-071

```
── RUNNING (non-blocking: user may leave; progress also in Réglages › Données) ──
   Import en cours… 120 / 214 séances (hSm + progress bar)
   L'import continue en arrière-plan. Tu peux commencer à t'entraîner. (bodySm t2)
   [ Continuer ] primary lg → onboarding next / back to settings
── DONE (toast + local notification) ──
   ✓ 214 séances importées · records recalculés (toast 4 s)
   Notification: « Import terminé — 214 séances de Hevy sont dans PRSET. »
```

Keys: `import.progress.running` « Import en cours… {{done}} / {{total}} séances », `import.background`,
`common.continue`, `import.progress.done` « {{count}} séances importées · records recalculés »,
`import.progress.notificationTitle` « Import terminé », `import.progress.notificationBody`
« {{count}} séances de {{source}} sont dans PRSET. », `import.progress.failed` « Import interrompu : {{reason}} » + `common.retry`.

---

## R1 · Restaurer depuis Drive · route `/settings/backup/restore` (also from onboarding « J'ai déjà une sauvegarde ») · ticket T-082

```
── STEP 1 (not signed in) ─────────────────────────────────
   Retrouve tes données (type.h)
   Connecte le compte Google qui contient ta sauvegarde PRSET. (bodySm t2)
   [ G  Se connecter avec Google ] primary lg
── STEP 2 (searching) ─────────────────────────────────────
   ⟳ Recherche de ta sauvegarde… (hSm)
── STEP 3 (found) ─────────────────────────────────────────
┌─ Card ───────────────────────────────────────────────────┐
│ ☁️ Sauvegarde trouvée (hSm)                              │
│ 214 séances · 12 photos · dernière le 12 août (bodySm)   │
│ thomas@gmail.com (caption t3)                            │
└──────────────────────────────────────────────────────────┘
   Ce téléphone contient déjà 3 séances : elles seront fusionnées, rien n'est écrasé. (caption t3, only if local data)
   [ ◉ Restaurer ] primary lg
   [ Garder ce téléphone tel quel ] ghost md
── STEP 3' (not found) ────────────────────────────────────
   EmptyState « Aucune sauvegarde sur ce compte » + « Vérifie le compte Google, ou active la sauvegarde pour en créer une. » + [ Activer la sauvegarde ] + [ Essayer un autre compte ]
── STEP 4 (restoring) ─────────────────────────────────────
   ⟳ Restauration… séances 214/214 · photos 3/12 (progress) — photos continue in background
── STEP 5 (done) ──────────────────────────────────────────
   ✓ Tes données sont de retour. (type.h) · 214 séances · records recalculés (caption) · [ Continuer ] primary lg
```

| Element | Label FR (key) |
|---|---|
| step 1 | `backup.restoreTitle` · `backup.restoreBody` · `settings.pages.backup.connect` |
| step 2 | `backup.searching` « Recherche de ta sauvegarde… » |
| found | `backup.found` « Sauvegarde trouvée » · `backup.foundDetail` « {{workouts}} séances · {{photos}} photos · dernière le {{date}} » · `backup.mergeNote_one/_other` « Ce téléphone contient déjà {{count}} séance(s) : elles seront fusionnées, rien n'est écrasé. » · `backup.restoreCta` « Restaurer » · `backup.keepLocal` « Garder ce téléphone tel quel » |
| not found | `backup.notFoundTitle` « Aucune sauvegarde sur ce compte » · `backup.notFoundBody` · `backup.enable` « Activer la sauvegarde » · `backup.otherAccount` « Essayer un autre compte » |
| restoring | `backup.restoring` « Restauration… séances {{done}}/{{total}} · photos {{pDone}}/{{pTotal}} » |
| done | `backup.doneTitle` « Tes données sont de retour. » · `backup.doneDetail` « {{count}} séances · records recalculés » · `common.continue` |
| errors | `errors.driveAuth` « Connexion Google refusée » · `errors.offline` · `errors.backupCorrupt` « Sauvegarde illisible » |

---

## P1 · Explication de permission — Notifications · component `PermissionExplain` (route `/onboarding/permissions` and inline from settings) · ticket T-005

```
   🔔 (icon 64, centred)
   Reste dans le rythme (type.h centred)
   PRSET t'envoie une notification à la fin du timer de repos
   et pour tes rappels d'entraînement. Rien d'autre. (bodySm t2 centred)
   [ ◉ Activer les notifications ] primary lg   → OS prompt
   [ Plus tard ] ghost md
```
Keys: `permissions.notifications.title`, `.body`, `.cta`, `common.later`. Denied afterwards → in
settings, row `settings.pages.notifications.denied` + open system settings.

## P2 · Explication de permission — Photos / Appareil photo · same component · tickets T-021, T-061

```
   📷  Tes photos, ton téléphone (h)
   Pour ajouter une photo à une séance ou suivre ta progression. Elles ne quittent jamais
   ton téléphone, sauf si tu actives la sauvegarde Drive. (bodySm)
   [ Autoriser l'accès ] primary lg · [ Plus tard ] ghost
```
Keys: `permissions.photos.title`, `.body`, `.cta`. Camera variant: `permissions.camera.title/body/cta`.
Preview strings for scheduled notifications: `permissions.timerPreview` « Repos terminé — {{exercise}}, série {{n}} »,
`permissions.workoutReminderPreview` « C'est jour de séance 💪 », `permissions.weighInPreview` « C'est l'heure de la pesée 📏 »,
`permissions.streakPreview` « Plus qu'une séance cette semaine pour garder ton streak 🔥 ».

---

## G · Copy générique (used by `src/components/ui` — T-002)

| Component | Default copy (key) | Rules |
|---|---|---|
| Toast (2,5 s) | message only | one at a time, bottom above tab bar; with action → 5 s |
| Toast undo | action `common.undo` « Annuler » | after deletions (set, measurement, photo, routine) |
| ConfirmDialog (destructive) | title from caller, confirm `common.delete` (fail), cancel `common.cancel` | only for irreversible actions (spec 11.0) |
| ConfirmDialog (neutral) | confirm `common.ok` / `common.yes`, cancel `common.no` | — |
| EmptyState | title + body + CTA from caller; generic `common.emptyTitle` « Rien ici pour l'instant » | illustration optional |
| Offline banner | `common.offlineBanner` « Hors ligne — tout fonctionne, la sauvegarde attendra. » | shown only on screens that need network (backup, Strava, import from Drive) |
| Skeleton | no text | a11y `common.loading` |
| Error (generic) | `common.error` « Une erreur est survenue » + `common.retry` « Réessayer » | never a raw stack |
| Field errors | `errors.required` « Champ obligatoire » · `errors.invalidNumber` « Nombre invalide » · `errors.tooLong` « Trop long ({{max}} caractères max) » | — |
| Network / services | `errors.offline` « Pas de connexion » · `errors.googleSignIn` « Connexion Google impossible » · `errors.driveAuth` · `errors.driveQuota` « Google Drive est plein » · `errors.backupCorrupt` · `errors.purchase` « Achat impossible pour le moment » · `errors.unknown` « Erreur inattendue » | — |
| Buttons (shared) | `common.ok` « OK » · `common.yes` « Oui » · `common.no` « Non » · `common.retry` · `common.remove` « Retirer » · `common.camera` « Prendre une photo » · `common.gallery` « Galerie » · `common.disconnect` « Déconnecter » · `common.on` « Activé » · `common.off` « Désactivé » · `common.today` « Aujourd'hui » · `common.yesterday` « Hier » | — |
