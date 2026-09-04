# Réglages — screen specs

> Written wireframes in the style of `specs/13-maquettes-logger.md`: viewport 390 × 844, 4-pt grid,
> screen margins 16, sizes from `src/theme/tokens.ts`. Legend: `░` translucent chrome · `▓` solid
> surface / primary · `◉` primary action · `═` hairline · `[ ]` button · `( )` toggle/segment ·
> `›` chevron (sub-page). Labels are the FRENCH strings with their i18n key.
>
> Adapted from `specs/09-reglages.md` per `docs/ARCHITECTURE.md` §7: **no e-mail, password, pseudo
> change, linked accounts or account deletion** (there is no account), **no Abonnement section**
> (nothing is paid), **no Compte privé / comptes bloqués / masquer de la recherche** (no social).
> Every control is bound to `useSettings` (`src/store/settings.ts`); changes apply immediately, no
> "save" button on settings pages except sheets.
>
> **Common anatomy.** Page = `Screen` with app bar 56 (‹ back + title `type.title`). Section header =
> `type.micro` `t3`, 24 top / 8 bottom. Rows are grouped in a `Card lvl1` with hairlines between rows.
> **Row = 56 pt**: label `body` `t1` left (secondary caption `t3` under it when needed), control or value
> `bodySm` `t3` right, `›` chevron 16 `t4` when the row opens a sub-page. Destructive rows use `fail`.
> Toggle rows toggle on the whole row tap. Selection rows (units, theme…) use `SegmentedControl`
> inline when ≤ 4 options, otherwise a `Sheet` with a radio list.

Screens: S0 Réglages · S1 Sauvegarde Google Drive · S2 Unités & format · S3 Séance (+ S3b Inventaire
de plaques) · S4 Apparence · S5 Notifications (+ S5b Rappel d'entraînement) · S6 Partage · S7
Intégrations · S8 Données · S9 À propos & aide · S10 Zone de danger.

---

## S0 · Réglages · route `/settings` · ticket T-110

**Entry points.** Profil ⚙️ (`profile.settings`). **Exit.** ‹ back to Profil.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  ‹   Réglages (settings.title)
┌─ Card ────────────────────────────────┐
│ ☁️ Sauvegarde Google Drive  Connecté ›│  value = « Connecté » / « Désactivée » (settings.pages.backup.stateOn/Off)
└───────────────────────────────────────┘
   PRÉFÉRENCES
┌───────────────────────────────────────┐
│ Unités & format             kg · cm › │
│ Séance                              › │
│ Apparence                    Sombre › │
│ Notifications                       › │
│ Partage                       Privé › │
└───────────────────────────────────────┘
   CONNEXIONS
┌───────────────────────────────────────┐
│ Intégrations           Strava ✓ / —  ›│
│ Données                             › │
└───────────────────────────────────────┘
   PRSET
┌───────────────────────────────────────┐
│ 💛 Soutenir PRSET                   › │  → /settings/support (09 § U1)
│ À propos & aide                     › │
└───────────────────────────────────────┘
┌───────────────────────────────────────┐
│ Zone de danger (fail)               › │
└───────────────────────────────────────┘
   PRSET 0.1.0 (12)  ·  caption t4 centred (settings.version)
```

| Row | Label FR (key) | Value / control | → |
|---|---|---|---|
| Backup | Sauvegarde Google Drive (`settings.backup`) | `settings.pages.backup.stateOn` « Connecté » · `stateOff` « Désactivée » · `stateError` « Erreur » (fail) | S1 |
| Units | Unités & format (`settings.units`) | « {{weight}} · {{length}} » | S2 |
| Workout | Séance (`settings.workout`) | — | S3 |
| Appearance | Apparence (`settings.appearance`) | `theme.dark/light/system` | S4 |
| Notifications | Notifications (`settings.notifications`) | `common.on/off` count | S5 |
| Sharing | Partage (`settings.sharing`) | `visibility.*` | S6 |
| Integrations | Intégrations (`settings.integrations`) | « Strava ✓ » (`settings.pages.integrations.stravaShort`) or « — » | S7 |
| Data | Données (`settings.data`) | — | S8 |
| Support | Soutenir PRSET (`settings.support`) | 💛 leading | 09 § U1 |
| About | À propos & aide (`settings.about`) | — | S9 |
| Danger | Zone de danger (`settings.danger`) | tone `fail` | S10 |
| Footer | `settings.version` « PRSET {{version}} ({{build}}) » | 7 taps → toggles a debug flag (toast `settings.debugOn/Off`) | — |

**States.** Never empty. Offline: identical. **Accessibility.** Rows are `button` with value in the label.
**Spec refs.** `specs/09-reglages.md` (all), `docs/ARCHITECTURE.md` §7.

---

## S1 · Sauvegarde Google Drive · route `/settings/backup` · tickets T-080, T-082, T-083

**Purpose.** Turn on/off the backup to the user's own Drive, see its state, restore, disconnect.

```
░░░  ‹   Sauvegarde Google Drive
── DISCONNECTED ───────────────────────────────────────────
┌─ Card ───────────────────────────────────────────────────┐
│ ☁️ (icon 40)                                             │
│ Tes données restent sur ton téléphone. (hSm)             │
│ Active la sauvegarde pour les retrouver sur un nouveau   │
│ téléphone. Elles vont dans TON Google Drive, dans un     │
│ dossier privé que seule l'app peut lire. (bodySm t2)     │
│ [ G  Se connecter avec Google ]  primary lg 56           │
│ Rien n'est envoyé ailleurs. (caption t3)                 │
└──────────────────────────────────────────────────────────┘
   [ J'ai déjà une sauvegarde ] ghost md → 09 § R1 (restore flow)
── CONNECTED ──────────────────────────────────────────────
┌─ Card ───────────────────────────────────────────────────┐
│ ● thomas@gmail.com (body)            Connecté (caption success) │
│ Dernière sauvegarde : il y a 12 min (caption t3)         │
│ 214 séances · 3,1 Mo · 12 photos (caption t3)            │
│ ═══════════════════════════════════════════════════════ │
│ ( Sauvegarde automatique )                        ●on   │  row 56 toggle
│ ( Photos uniquement en Wi-Fi )                    ●on   │  row 56 toggle
│ Sauvegarder maintenant                     ⟳ / ✓ ›     │  row 56 action (spinner while running)
│ Restaurer depuis Drive                             ›     │  row 56 → 09 § R1
└──────────────────────────────────────────────────────────┘
┌─ Card ───────────────────────────────────────────────────┐
│ Déconnecter Google                                       │  row 56 t1 → ConfirmDialog
│ Supprimer la sauvegarde Drive (fail)                     │  row 56 → double ConfirmDialog
└──────────────────────────────────────────────────────────┘
── ERROR ROW (any state) ──────────────────────────────────
│ ⚠ Dernière tentative échouée : hors ligne (caption fail)  [ Réessayer ] sm │
```

| Element | Label FR (key) | Behaviour | States |
|---|---|---|---|
| Explanation | `settings.pages.backup.introTitle`, `.introBody`, `.nothingElse` | — | — |
| Google button | `settings.pages.backup.connect` « Se connecter avec Google » (Google "G" logo leading, official colours) | `signIn()` (T-080) → on success run `sync()` → connected state | error → toast `errors.googleSignIn` |
| Have backup | `onboarding.haveAccount` « J'ai déjà une sauvegarde » | → restore flow (09 § R1) | — |
| Account line | e-mail (`googleAccountEmail`) + `settings.pages.backup.stateOn` | — | — |
| Last backup | `settings.pages.backup.last` « Dernière sauvegarde : {{ago}} » | date-fns `formatDistanceToNow` fr | never → `settings.pages.backup.never` « Jamais » |
| Totals | `settings.pages.backup.totals` « {{workouts}} séances · {{size}} · {{photos}} photos » | — | — |
| Auto toggle | `settings.pages.backup.auto` « Sauvegarde automatique » | `settings.syncEnabled` | off → engine skips triggers, manual still works |
| Wi-Fi toggle | `settings.pages.backup.photosWifi` « Photos uniquement en Wi-Fi » | `settings.photosWifiOnly` | — |
| Backup now | `settings.pages.backup.now` « Sauvegarder maintenant » | `sync()` ; spinner ; toast `settings.pages.backup.done` « Sauvegarde à jour » | offline → toast `common.offlineBanner` |
| Restore | `settings.pages.backup.restore` « Restaurer depuis Drive » | → 09 § R1 | — |
| Disconnect | `settings.pages.backup.disconnect` « Déconnecter Google » | `ConfirmDialog` title `settings.pages.backup.disconnectTitle`, body `.disconnectBody` « Tes données restent sur ce téléphone et dans ton Drive. La sauvegarde s'arrête. », confirm `common.disconnect` | — |
| Delete backup | `settings.pages.backup.deleteDrive` « Supprimer la sauvegarde Drive » (fail) | 1st `ConfirmDialog` `.deleteDriveBody` « Supprime le fichier de sauvegarde et les photos de ton Drive. Ce téléphone garde ses données. » → 2nd dialog `.deleteDriveConfirm2` « Vraiment supprimer ? Cette action est définitive. » → `files.delete` → toast `.deleted` | — |
| Error row | `settings.pages.backup.lastError` « Dernière tentative échouée : {{reason}} » + `common.retry` | `sync()` | reasons: `errors.offline`, `errors.driveQuota`, `errors.driveAuth`, `errors.unknown` |

**Spec refs.** `docs/ARCHITECTURE.md` §5; `specs/09-reglages.md` › Compte (adapted).

---

## S2 · Unités & format · route `/settings/units` · ticket T-110

```
░░░  ‹   Unités & format
┌─ Card ──────────────────────────────────┐
│ Poids                    ( kg | lb )    │  Segmented 36 right, width 120
│ Distance                 ( km | mi )    │
│ Mensurations             ( cm | in )    │
└─────────────────────────────────────────┘
   CALENDRIER
┌─────────────────────────────────────────┐
│ Premier jour de la semaine  Lundi ▾     │  row → Sheet radio: Lundi / Dimanche / Samedi
│   Impacte tous les graphiques et le streak. (caption t3 under the row)
└─────────────────────────────────────────┘
   LANGUE
┌─────────────────────────────────────────┐
│ Langue                    Système ▾     │  row → Sheet radio: Système / Français / English
└─────────────────────────────────────────┘
```

| Element | Label FR (key) | Binding |
|---|---|---|
| Poids | `settings.pages.units.weight` · options `units.kg` / `units.lb` | `weightUnit` |
| Distance | `settings.pages.units.distance` · `units.km` / `units.mi` | `distanceUnit` |
| Mensurations | `settings.pages.units.length` · `units.cm` / `units.in` | `lengthUnit` |
| Week start | `settings.pages.units.weekStart` · `weekdays.long.monday/sunday/saturday` · caption `settings.pages.units.weekStartHint` | `weekStart` |
| Language | `settings.pages.units.language` · `settings.pages.units.languageSystem` / « Français » / « English » (literal names) | `language` → `initI18n` immediately |

---

## S3 · Séance · route `/settings/workout` · ticket T-110

```
░░░  ‹   Séance
   TIMER DE REPOS
┌─────────────────────────────────────────┐
│ Durée par défaut               2:00 ▾   │  row → wheel Sheet 0:30 → 5:00 step 15 s
│ ( Démarrage automatique )        ●on    │
│ ( Vibration à la fin )           ●on    │
│ ( Son à la fin )                 ○off   │
│ Son                          Cloche ▾   │  row (only when Son on) → Sheet radio: Cloche / Bip / Claquement (plays a preview)
└─────────────────────────────────────────┘
   CLAVIER
┌─────────────────────────────────────────┐
│ Incrément par défaut ( 1 | 1,25 | 2,5 | 5 ) kg │  Segmented 36 (unit label follows weightUnit)
│ ( Afficher le RPE )              ○off   │
│ ( Valeurs précédentes en placeholder ) ●on │
│   Valider sans saisir reprend la performance précédente. (caption t3)
└─────────────────────────────────────────┘
   BARRE & PLAQUES
┌─────────────────────────────────────────┐
│ Poids de barre par défaut ( 20 | 15 | 10 | Autre ) kg │  « Autre » → inline Field num
│ Inventaire de plaques      7 paires ›   │  → S3b
└─────────────────────────────────────────┘
   PENDANT LA SÉANCE
┌─────────────────────────────────────────┐
│ ( Garder l'écran allumé )        ●on    │
│ ( Repos après la dernière série du superset ) ●on │
└─────────────────────────────────────────┘
```

| Element | Label FR (key) | Binding / behaviour |
|---|---|---|
| Rest default | `settings.pages.workout.restDefault` · value `m:ss` | `restDefaultS`; wheel Sheet title `settings.pages.workout.restDefault`, `common.ok` |
| Auto-start | `settings.pages.workout.restAutoStart` | `restAutoStart` |
| Vibration | `settings.pages.workout.timerVibration` | `timerVibration` |
| Sound | `settings.pages.workout.timerSound` · sound picker `settings.pages.workout.sound` · options `settings.pages.workout.sounds.bell/beep/clack` | `timerSound`, `timerSoundName` (T-110 adds) |
| Increment | `settings.pages.workout.increment` | `weightIncrement` |
| RPE | `settings.pages.workout.showRpe` | `showRpe` |
| Placeholders | `settings.pages.workout.previousPlaceholder` + caption `.previousPlaceholderHint` | `previousAsPlaceholder` |
| Bar | `settings.pages.workout.barWeight` · `settings.pages.workout.barOther` « Autre » | `barKg` |
| Inventory | `settings.pages.workout.inventory` · value `settings.pages.workout.inventoryPairs_one/_other` « {{count}} paire(s) » | → S3b |
| Keep awake | `settings.pages.workout.keepAwake` | `keepAwake` |
| Superset rest | `settings.pages.workout.supersetRest` | `supersetRestAfterLastOnly` |

### S3b · Inventaire de plaques · Sheet (full height) · tickets T-110, T-017

```
┌──── Sheet lvl2 ────────────────────────────────┐
│  ✕            Inventaire de plaques             │
│  Nombre de PAIRES disponibles par disque. (caption t3)
│  ● 25 kg (disc 24, PLATES colour)   [ − ]  2  [ + ] │ row 56, Stepper 0–10, num value
│  ● 20 kg                            [ − ]  2  [ + ] │
│  ● 15 kg                            [ − ]  2  [ + ] │
│  ● 10 kg                            [ − ]  2  [ + ] │
│  ● 5 kg                             [ − ]  2  [ + ] │
│  ● 2,5 kg                           [ − ]  2  [ + ] │
│  ● 1,25 kg                          [ − ]  2  [ + ] │
│  Plus petit incrément possible : 2,5 kg (caption t3)   ← smallestIncrementKg
│  [ Réinitialiser ] ghost sm                            │
└─────────────────────────────────────────────────┘
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| hint | `settings.pages.workout.inventoryHint` | — |
| stepper rows | `{{kg}} kg` via `units.kgValue` « {{value}} kg » | `plateInventory[i].pairs` 0–10, selection haptic per tick, disc colour from `PLATES` |
| smallest | `settings.pages.workout.smallestIncrement` « Plus petit incrément possible : {{value}} » | — |
| reset | `settings.pages.workout.inventoryReset` « Réinitialiser » | `DEFAULT_INVENTORY` |

---

## S4 · Apparence · route `/settings/appearance` · tickets T-110, T-111

```
░░░  ‹   Apparence
┌─────────────────────────────────────────┐
│ Thème     ( Sombre | Clair | Système )  │  Segmented 36 → theme fade 250 ms
│   Le sombre est fait pour la salle. (caption t3)
└─────────────────────────────────────────┘
   ACCESSIBILITÉ (read-only mirrors of OS settings, caption t3)
┌─────────────────────────────────────────┐
│ Réduire les animations     Système : on │
│ Réduire la transparence    Système : off│
│ Contraste augmenté         Système : off│
└─────────────────────────────────────────┘
   Ces réglages suivent ceux de ton téléphone. [ Ouvrir les réglages système ] ghost sm (Linking.openSettings)
```

| Element | Label FR (key) | Binding |
|---|---|---|
| Theme | `settings.pages.appearance.theme` · `theme.dark/light/system` · hint `.themeHint` | `theme` |
| A11y rows | `settings.pages.appearance.reduceMotion/reduceTransparency/increaseContrast` · value `settings.pages.appearance.system` « Système : {{state}} » | `AccessibilityInfo` (read-only) |
| Open settings | `settings.pages.appearance.openSystem` | `Linking.openSettings()` |

---

## S5 · Notifications · route `/settings/notifications` · tickets T-110, T-062, T-005

```
░░░  ‹   Notifications
┌─────────────────────────────────────────┐
│ ( Notifications )                 ●on   │  master toggle ; if OS permission denied: row shows « Refusées » + [ Ouvrir les réglages ]
└─────────────────────────────────────────┘
   RAPPELS
┌─────────────────────────────────────────┐
│ Rappels d'entraînement  Lun · Mer · Ven 18:30 › │ → S5b
│ Rappel de pesée               Désactivé › │ → 07 § B8
│ ( Streak )                        ●on   │  caption: « Plus qu'une séance cette semaine »
│ Fin du timer de repos      Toujours actif │ caption t3 (info row, no control)
└─────────────────────────────────────────┘
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Master | `settings.pages.notifications.master` · denied state `.denied` « Refusées » + `settings.pages.appearance.openSystem` | first enable → permission explanation (09 § P1) then OS prompt |
| Workout reminders | `settings.pages.notifications.workoutReminders` · value `body.reminderValue` / `body.reminderOff` | → S5b |
| Weigh-in | `settings.pages.notifications.weighIn` | → 07 § B8 |
| Streak | `settings.pages.notifications.streak` · caption `.streakHint` | `notifStreak` |
| Timer | `settings.pages.notifications.timer` · `.timerAlways` « Toujours actif » | info |

### S5b · Rappel d'entraînement · Sheet · ticket T-062
Same anatomy as 07 § B8 with title `settings.pages.notifications.workoutReminders`, preview text
`permissions.workoutReminderPreview` « C'est jour de séance 💪 », binding `notifWorkoutReminders`.

---

## S6 · Partage · route `/settings/sharing` · ticket T-110

```
░░░  ‹   Partage
┌─────────────────────────────────────────┐
│ Visibilité par défaut des séances       │
│ ( Publique | Abonnés | Privée )         │  Segmented 36 (visibility.*)
│   Ne change rien sur ce téléphone : c'est l'étiquette proposée à la fin de chaque séance
│   et la règle pour Strava (une séance privée n'est jamais publiée). (caption t3)
└─────────────────────────────────────────┘
```

| Element | Label FR (key) | Binding |
|---|---|---|
| Default visibility | `settings.pages.sharing.defaultVisibility` + hint `.hint` | `defaultVisibility` |

---

## S7 · Intégrations · route `/settings/integrations` · tickets T-100, T-101, T-113

```
░░░  ‹   Intégrations
── STRAVA — DISCONNECTED ──────────────────────────────────
┌─ Card ───────────────────────────────────────────────────┐
│ Strava (hSm)                                             │
│ Publie tes séances de muscu sur ton fil Strava, avec ton │
│ volume et tes records. (bodySm t2)                       │
│ ┌──────────────────────────────┐                         │
│ │  Connect with Strava (official orange button asset, 48) │ ← Pressable, image unmodified
│ └──────────────────────────────┘                         │
│ Powered by Strava (official logo asset, left)            │
└──────────────────────────────────────────────────────────┘
── CONNECTED ──────────────────────────────────────────────
┌─ Card ───────────────────────────────────────────────────┐
│ Strava                         Connecté : Thomas R. ✓    │
│ ( Publier automatiquement mes séances )          ●on     │
│   Les séances privées ne sont jamais publiées. (caption) │
│ Powered by Strava                                        │
│ ═══════                                                  │
│ Déconnecter (ghost sm, right)                            │
└──────────────────────────────────────────────────────────┘
── FAILED PUBLICATIONS (only when > 0) ────────────────────
   À PUBLIER (micro t3)
┌──────────────────────────────────────────────────────────┐
│ Push A · 28 août      Échec ×5      [ Réessayer ] sm     │  row 56
│ Legs · 30 août        En attente (t3)                    │
└──────────────────────────────────────────────────────────┘
── RECONNECT (token revoked) ──────────────────────────────
│ ⚠ Reconnecte ton compte Strava (fail) + [ Connect with Strava ] │
── SANTÉ ──────────────────────────────────────────────────
┌──────────────────────────────────────────────────────────┐
│ Apple Santé / Health Connect     Bientôt ›  (V1.1, disabled row, caption settings.pages.integrations.healthSoon)
└──────────────────────────────────────────────────────────┘
```

| Element | Label FR (key) | Behaviour | States |
|---|---|---|---|
| Explanation | `strava.explain` | — | — |
| Connect | `strava.connect` (image, a11y « Connect with Strava ») | `connectStrava()` → connected | not configured build → replaced by caption `strava.notConfigured` |
| Powered by | `strava.poweredBy` (logo asset) | — | always shown when Strava data/branding is present (spec 16.7) |
| Connected line | `strava.connectedAs` « Connecté : {{name}} » | — | — |
| Auto toggle | `strava.autoPublish` + caption `strava.privateNever` | `stravaAutoPublish` | — |
| Disconnect | `strava.disconnect` | `ConfirmDialog` `strava.disconnectConfirm` « Tes séances déjà publiées restent sur Strava. » → `disconnectStrava()` | — |
| Failed list | `strava.queueTitle` « À publier » · row: workout title · date · `strava.failed` « Échec ×{{count}} » / `strava.pending` « En attente » · `strava.retry` | `retryPublish(workoutId)` | 429 → `strava.rateLimited` « Quota Strava atteint, réessai demain » |
| Reconnect | `strava.reconnect` (fail) + Connect button | `connectStrava()` | shown when `stravaConnected && tokens revoked` |
| Health | `settings.pages.integrations.health` · `.healthSoon` « Bientôt » | disabled in V1 | T-113 enables |

**Spec refs.** `specs/16-integration-strava.md` §16.4, §16.6, §16.7; `docs/ARCHITECTURE.md` §6.

---

## S8 · Données · route `/settings/data` · tickets T-071, T-072

```
░░░  ‹   Données
   IMPORTER
┌─────────────────────────────────────────┐
│ Importer depuis Hevy                  › │ → 09 § I2 (source=hevy)
│ Importer depuis Strong                › │ → 09 § I2 (source=strong)
│   Dernier import : Hevy, 214 séances, 2 sept. (caption t3, from imports table)
└─────────────────────────────────────────┘
   EXPORTER
┌─────────────────────────────────────────┐
│ Exporter en CSV                       › │ → builds 2 files (séances+séries, mesures) → share sheet
│ Exporter la sauvegarde complète (JSON)› │ → backup.json → share sheet
│   Tes données t'appartiennent : les fichiers sont lisibles par n'importe quel tableur. (caption)
└─────────────────────────────────────────┘
   STOCKAGE
┌─────────────────────────────────────────┐
│ Vider le cache des médias      42 Mo    │ → ConfirmDialog → expo-image clearDiskCache → toast
│   N'affecte jamais tes séances ni tes photos. (caption t3)
└─────────────────────────────────────────┘
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Import rows | `settings.pages.data.importHevy` / `.importStrong` · caption `.lastImport` « Dernier import : {{source}}, {{count}} séances, {{date}} » | → import flow |
| Export CSV | `settings.pages.data.exportCsv` | progress toast `settings.pages.data.exporting` → share sheet |
| Export JSON | `settings.pages.data.exportJson` · caption `.exportHint` | idem |
| Cache | `settings.pages.data.clearCache` · value size · caption `.clearCacheHint` | `ConfirmDialog` `.clearCacheConfirm` → toast `.cacheCleared` |

---

## S9 · À propos & aide · route `/settings/about` · tickets T-110, T-091

```
░░░  ‹   À propos & aide
   [ PRSET wordmark 32 ]  Battre ses records, série après série. (caption t3)
   Version 0.1.0 (12) (caption t4)
┌─────────────────────────────────────────┐
│ 💛 Soutenir PRSET                     › │ → 09 § U1
│ Suggérer une fonctionnalité           › │ → GitHub issues URL (WebBrowser)
│ Signaler un bug                       › │ → GitHub issues (bug template)
│ Noter l'app                           › │ → expo-store-review requestReview (fallback store URL)
└─────────────────────────────────────────┘
┌─────────────────────────────────────────┐
│ Code source (GitHub)                  › │
│ Licences open source                  › │ → static list screen (settings.pages.about.licenses)
│ Conditions d'utilisation              › │ → site URL
│ Politique de confidentialité          › │ → site URL
└─────────────────────────────────────────┘
   Gratuit, sans pub, open source. Fait en France. (caption t3 centred)
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| tagline / version | `app.tagline` · `settings.version` | 7 taps on version → debug flag |
| Support | `settings.support` | → U1 |
| Suggest / bug | `settings.pages.about.suggest` / `.reportBug` | `WebBrowser.openBrowserAsync` |
| Rate | `settings.pages.about.rate` | `StoreReview.requestReview()` |
| Source | `settings.pages.about.source` | GitHub repo |
| Licences | `settings.pages.about.licenses` | static screen listing deps + GPL-3.0 notice (`settings.pages.about.licenseNotice`) |
| Terms / privacy | `settings.pages.about.terms` / `.privacy` | site pages (T-115) |
| Footer | `settings.pages.about.footer` | — |

---

## S10 · Zone de danger · route `/settings/danger` · ticket T-110

```
░░░  ‹   Zone de danger
┌─ Card (hairline fail 40 %) ─────────────────────────────┐
│ Effacer toutes mes données locales (hSm fail)           │
│ Supprime séances, routines, mesures, photos et réglages │
│ de CE téléphone. Ta sauvegarde Google Drive, si elle    │
│ existe, n'est pas touchée. (bodySm t2)                  │
│ [ Effacer mes données ] destructive md                  │
└─────────────────────────────────────────────────────────┘
── Confirmation Sheet ─────────────────────────────────────
│  Pour confirmer, tape SUPPRIMER                          │
│  ┌──────────────────┐                                    │
│  │ SUPPRIMER        │  Field, autocapitalize characters  │
│  └──────────────────┘                                    │
│  [ Effacer définitivement ] destructive lg (enabled only when text === "SUPPRIMER")
│  [ Annuler ] ghost                                       │
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| title / body | `settings.pages.danger.title` / `.body` | — |
| button | `settings.pages.danger.cta` « Effacer mes données » | opens sheet |
| sheet | `settings.pages.danger.typeToConfirm` « Pour confirmer, tape {{word}} » · word `settings.pages.danger.word` « SUPPRIMER » · `settings.pages.danger.confirm` « Effacer définitivement » | wipes SQLite tables, MMKV, documents dir, secure store (Strava), signs out Google (keeps Drive file) → restart to onboarding ; toast none |
| after | onboarding intro | — |

**Spec refs.** `specs/09-reglages.md` › Compte › Supprimer (adapted: local wipe, no account).
