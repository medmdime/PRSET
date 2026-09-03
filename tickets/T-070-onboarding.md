# T-070 · Onboarding 0.1–0.11 (no auth): intro, username/avatar, questionnaire, permissions, import question, backup proposal, end

- **Status:** done
- **Epic:** E6 Onboarding/Import
- **Depends on:** T-002, T-005
- **Spec:** `specs/01-onboarding-auth.md` (all sections, **adapted**: no §0.3–0.7 auth), `specs/00-vision-navigation.md` §8 parcours 1, `specs/06-profil-statistiques.md` §6.6 (weekly goal → streak)
- **Board:** sections "ONBOARDING — Première séance en moins de deux minutes", "0.2 Intro — slide 1 / 3", "0.8 Questionnaire — fréquence cible (4 / 4)", "0.10 Import — aperçu & mapping"
- **Screen spec:** `docs/screens/01-onboarding.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

A new user opens PRSET and reaches their first workout in under two minutes without creating any
account: 3 intro slides → a local username + avatar → a 4-step questionnaire (units, experience,
goals, weekly goal) → a notifications explanation → "Tu utilises déjà Hevy ou Strong ?" → an optional
"Sauvegarder sur Google Drive ?" → "C'est parti 💪". Every step can be skipped except units, every
step can be revisited with Back, and closing the app mid-way resumes at the same step. Everything
works offline.

## Context you need

- `docs/ARCHITECTURE.md` §7: **there is no account.** Spec 01 §0.3–0.7 (Apple / Google / Strava /
  e-mail login, e-mail verification, pseudo availability) is **deleted**. Google is only used to reach
  Drive (T-080/T-082) and is proposed at the end, skippable.
- `src/store/settings.ts` already holds `onboardingDone`, `username`, `displayName`, `avatarUri`,
  `experience`, `goals`, `weeklyGoal`, `weightUnit`, `distanceUnit`, `lengthUnit`, `birthDate`, `sex`.
  Add `onboardingStep: OnboardingStep | null` (see plan) to resume.
- `src/app/index.tsx` currently redirects to `/(tabs)/workout`; it becomes the splash gate.
- Primitives from T-002: `Button`, `Text`, `Screen`, `Field`, `SegmentedControl`, `Chip`, `Stepper`,
  `Toggle`, `IconButton`. Notifications explanation + prompt API from T-005 (`src/lib/notifications.ts`:
  `requestNotificationPermission()`).
- i18n keys already present: `onboarding.slide1/2/3`, `onboarding.start`, `onboarding.haveAccount`
  ("J'ai déjà une sauvegarde"), `onboarding.letsGo`, `common.*`, `import.*`.
- Do NOT implement the CSV import itself (T-071), Google Sign-In (T-080) or restore (T-082): call
  their entry points if they exist, otherwise show the screen with the CTA disabled and a
  `// TODO(T-071)` comment. Do NOT build the programs library (T-033): the end screen's second CTA
  navigates to `/(tabs)/routines`.

## Implementation plan

1. **Settings**: in `src/store/settings.ts` add
   `export type OnboardingStep = 'intro' | 'profile' | 'questionnaire' | 'permissions' | 'import' | 'backup' | 'done';`
   and the field `onboardingStep: OnboardingStep | null` (default `null`). Add `questionnaireStep: 1 | 2 | 3 | 4`
   (default 1). Bump the persist `version` to 2 with a `migrate` that fills the new fields.
2. **Gate** `src/app/index.tsx`: read `onboardingDone` from `useSettings`. If true → `<Redirect href="/(tabs)/workout" />`.
   Else → `<Redirect href={`/onboarding/${onboardingStep ?? 'intro'}`} />`. Register the group in
   `src/app/_layout.tsx`: `<Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />`.
3. **Routes** `src/app/onboarding/_layout.tsx` (a `Stack` with `headerShown: false`, `animation: 'slide_from_right'`)
   and one file per step. Each step writes `onboardingStep` on mount so a killed app resumes there.
   - `intro.tsx` (0.2): horizontal `FlatList` paging 3 slides, dots, `Button` "Commencer" → `profile`,
     ghost link "J'ai déjà une sauvegarde" → `backup?restore=1`. Slide visuals: reuse `Card` mocks
     (a SetRow-like 3-line table, a fake line chart via 4 `View`s, a lock icon) — no images needed.
     Copy from `onboarding.slide1..3` (slide 3 = "Tes données t'appartiennent, toujours.").
   - `profile.tsx` (0.7 adapted): `Field` username (`3–20`, `[a-z0-9_]`, lower-cased on input,
     inline ✓/✗ from a `validateUsername()` in `src/domain/profile.ts` — pure, tested), optional
     display name, avatar: `expo-image-picker` `launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 })`
     copied into `Paths.document/avatars/<id>.jpg` (expo-file-system `File`/`Directory` API — verify
     in `node_modules/expo-file-system/build/File.d.ts`), else an initials tile (`src/components/ui/Avatar.tsx`:
     2 initials on a deterministic veil colour computed from the username hash — colours from tokens
     `GLOW` at 24 % opacity over `s2`). "Continuer" disabled until username valid.
   - `questionnaire.tsx` (0.8): 4 sub-steps driven by `questionnaireStep`, progress "1/4":
     1. Units — `SegmentedControl` kg/lb and cm/in, pre-selected from `expo-localization`
        `getLocales()[0].regionCode` (US → lb/in, else kg/cm). **Not skippable.**
     2. Experience — 3 `Chip`s single-select (débutant / intermédiaire / avancé).
     3. Goals — 4 `Chip`s multi-select (prendre du muscle / force / perte de gras / forme générale).
     4. Weekly goal — `Stepper` 1→7 (default 3) + the chart preview from the board: 8 bars
        (mock values `[2,3,4,2,3,4,3,4]`), dashed goal line at the chosen value, bars ≥ goal in `t1`,
        bars below in `t4`; caption "Ligne pointillée = ton objectif. Barres sous l'objectif atténuées."
     "Passer" on steps 2–4; "Continuer" everywhere; each choice is written to `useSettings` immediately.
   - `permissions.tsx` (0.9): explanation screen ("pour tes rappels d'entraînement et la fin du timer
     de repos") → "Activer les notifications" calls T-005 `requestNotificationPermission()`, "Plus tard"
     skips. Health permission is NOT asked here (T-113).
   - `import.tsx` (0.10 entry only): title "Tu utilises déjà Hevy ou Strong ?", 3 buttons
     `[Hevy] [Strong] [Non, je pars de zéro]`. Hevy/Strong → `router.push('/import/csv?source=hevy')`
     (T-071 route; if it does not exist yet, show a toast "Bientôt" and continue). After the import
     screen returns (or "Non") → `backup`.
   - `backup.tsx`: "Sauvegarder sur Google Drive ?" with 3 bullet benefits (jamais perdu · nouveau
     téléphone · tes fichiers, ton compte), primary "Connecter Google" → T-080 `signIn()` then, if
     `restore=1` param, T-082 `restoreFromDrive()`; secondary "Plus tard". If T-080 is not implemented,
     the primary button is disabled with caption "Bientôt". Any error → toast, stay on the screen.
   - `done.tsx` (0.11): "C'est parti 💪", `Button` "Commencer une séance" → set `onboardingDone: true,
     onboardingStep: 'done'` then `router.replace('/(tabs)/workout')`; ghost "Explorer les programmes"
     → same but `/(tabs)/routines`.
4. **Back navigation**: every screen has a `‹` `IconButton` (except intro) using `router.back()`;
   Android hardware back does the same. Nothing is lost on back (values live in settings).
5. **Analytics events** of the spec are **not** implemented (no analytics SDK — ARCHITECTURE §1).
6. **i18n**: add under `onboarding.*`: `usernameLabel`, `usernameHelp` ("3 à 20 caractères, lettres,
   chiffres, _"), `usernameTaken` is NOT needed, `displayName`, `avatar`, `units`, `experience`,
   `experienceBeginner/Intermediate/Advanced`, `goals`, `goalMuscle/Strength/FatLoss/Fitness`,
   `weeklyGoal` ("Combien de séances par semaine ?"), `weeklyGoalUnit` ("séances par semaine"),
   `chartPreview` ("Aperçu de ton graphique"), `chartLegend`, `notifTitle`, `notifBody`, `notifEnable`,
   `importQuestion`, `importNo` ("Non, je pars de zéro"), `backupTitle`, `backupBullet1..3`,
   `backupConnect`, `startWorkout`, `explorePrograms`, `skip`. Mirror in `en.json`.

## Acceptance criteria

- [x] Fresh install (`onboardingDone: false`) opens `/onboarding/intro`; a user with `onboardingDone: true` never sees onboarding.
- [ ] Killing the app on the questionnaire step 3 and reopening lands on the questionnaire at step 3 with previous answers pre-filled.
- [x] Username: "Tom" is rejected (uppercase auto-lowered → "tom" accepted), "ab" rejected (too short), "jean-paul" rejected (hyphen), "jean_paul" accepted; `validateUsername` has tests in `src/domain/profile.test.ts`.
- [x] Units step cannot be skipped; every other step has a visible Passer/Plus tard.
- [ ] Weekly goal step: changing the stepper re-renders the dashed line and the bar dimming instantly.
- [ ] Notifications screen explains before the system prompt; declining continues the flow.
- [ ] "Non, je pars de zéro" → backup screen → "Plus tard" → done screen → "Commencer une séance" lands on the Séance tab with `onboardingDone: true`.
- [x] The whole flow works in airplane mode.
- [ ] All strings in FR and EN; `maxFontSizeMultiplier` respected; every button ≥ 44 pt.
- [x] `bun run check` passes.
- [x] Tests added: `src/domain/profile.test.ts` (username validation, initials computation).

## Out of scope

- CSV parsing / mapping screens → T-071. Google Sign-In → T-080. Restore from Drive → T-082.
- Programs library → T-033. Health permissions → T-113. Onboarding illustrations/animations polish → T-112.

## Notes (filled by the implementer)

- Gate decision extracted to pure `src/lib/onboarding.ts` (`resolveOnboardingTarget`, tested); each route writes `onboardingStep` on mount and answers live in `useSettings`, so resume/pre-fill hold by construction. Experience uses accessible option Cards per screen spec (not Chips); veil colour lives in the onboarding tile only, shared `Avatar` untouched. No i18n keys added — screen-spec keys already exist FR+EN. Import/Google CTAs disabled with `TODO(T-071/T-080/T-082)`.
- Status `blocked`: code complete and `bun run check` green, but on-device confirmation is still needed (I cannot run the simulator).
- // TODO(visual): kill on questionnaire step 3 → confirm it reopens at step 3 with answers pre-filled.
- // TODO(visual): stepper tick → confirm dashed goal line + bar dimming update instantly, no lag.
- // TODO(visual): notifications screen → confirm the OS prompt appears only after "Activer", and declining still goes to import.
- // TODO(visual): full tap-through "Non → backup → Plus tard → done → Commencer" lands on the Séance tab with `onboardingDone: true`; repeat at font scale 1.3 for wrapping/dock.

- Orchestrator 2026-09-03: status set to done; the unticked criteria are device checks, tracked for the human pass (F-012).
