# T-053 · Profile tab 5.1 + edit 5.2

- **Status:** done
- **Epic:** E4 Home, stats, profile
- **Depends on:** T-002, T-003
- **Spec:** `specs/06-profil-statistiques.md` §6.1, §6.2 — **adapted**: no Abonnés/Abonnements counters, no « Compte privé » toggle, no follow (`docs/ARCHITECTURE.md` §7) · `specs/01-onboarding-auth.md` §0.7 (username rules, initials avatar)
- **Board:** "5.3 Dashboard statistiques" header (avatar « TR », « Thomas R. », « @thomas_r · 🔥 6 semaines ») — drop the 248 / 64 followers counters
- **Screen spec:** `docs/screens/06-profile-stats.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

The Profil tab shows who is training: avatar (photo or initials tile), display name, @username, bio,
🔥 streak, the total number of workouts, and three buttons — Modifier le profil · Partager le profil ·
⚙️ Réglages — then a shortcuts row (📅 Calendrier · 🗂 Historique · 📏 Mesures · 🏆 Records) and, below,
the dashboard (T-054 mounts here). The edit screen changes avatar, name, username, bio, link, and the
private fields sex / birth date.

## Context you need

- Profile fields live in `useSettings()` (`src/store/settings.ts`): `username`, `displayName`, `bio`,
  `avatarUri`, `birthDate`, `sex` (+ add `link: string` in this ticket). No server, so the username is
  just a local handle (3–20 chars `[a-z0-9_]`, validated locally, **no availability check**).
- `totals(db)` from `src/db/repo/stats.ts` — if T-054 has not created it yet, add a minimal
  `totals(db)` returning `{ workouts, volumeKg, durationS }` (count of completed non-deleted workouts)
  with a bun test, and T-054 extends it.
- Streak: `computeStreak` (`src/domain/streak.ts`) with completed workout `startedAt`s.
- Avatar: `expo-image-picker` (1:1 crop) copied to `documentDirectory/profile/avatar.jpg`.
- « Partager le profil »: with no server there is no public page; share a **text card** via
  `expo-sharing`/`Share.share` — « {{name}} s'entraîne avec PRSET : {{workouts}} séances, série de
  {{streak}} semaines. » (no QR code in V1).
- Dashboard: leave a `<Dashboard />` slot (T-054); until it exists render the shortcuts only.

## Implementation plan

1. i18n: `profile.editProfile` « Modifier le profil », `profile.share` « Partager le profil », `profile.workouts_one` « {{count}} séance » / `_other` « {{count}} séances », `profile.streakWeeks` « 🔥 {{count}} semaines », `profile.shareText` « {{name}} s'entraîne avec PRSET : {{workouts}} séances, série de {{streak}} semaines. », `profile.edit.title` « Modifier le profil », `profile.edit.avatar` « Photo », `profile.edit.name` « Nom affiché », `profile.edit.username` « Pseudo », `profile.edit.usernameHint` « 3–20 caractères : minuscules, chiffres, underscore », `profile.edit.bio` « Bio », `profile.edit.link` « Lien », `profile.edit.sex` « Sexe », `profile.edit.birthDate` « Date de naissance », `profile.edit.private` « Privé — sert aux statistiques, jamais affiché », `profile.edit.save` « Enregistrer », `profile.edit.saved` « Profil mis à jour ».
2. `src/components/profile/Avatar.tsx`: `{ uri?: string | null; name: string; size: 40 | 64 | 96 }` —
   photo via expo-image or initials tile (`s2` background, `t1` text; monochrome — colour is status-only).
3. `src/components/profile/ProfileHeader.tsx`: `Avatar 96`, `h` display name (fallback: username),
   `caption t3` « @{{username}} · 🔥 {{streak}} semaines », `body` bio (≤ 150 chars), link (tap → `Linking.openURL`).
   Counter row: single `Card` with `numLg` workouts + `micro` « Séances » (tap → `/profile/history`).
   Buttons row: `Button secondary size="sm"` Modifier · Partager, `IconButton ⚙️` → `/settings` (T-110;
   until then disabled).
4. `src/components/profile/Shortcuts.tsx`: 4 `Card`s in a row (icon + `caption`): `/profile/calendar`,
   `/profile/history` (T-055), `/body` (T-060), `/profile/records` (T-056). Routes that do not exist yet
   render disabled with `tone="t5"`.
5. `src/app/(tabs)/profile.tsx`: `Screen` (scroll) → `ProfileHeader` → `Shortcuts` → `<Dashboard />`
   slot → ad marker. Bottom padding for the workout banner + tab bar.
6. `src/app/profile/edit.tsx`: form (`Field`s) bound to a local copy of the settings; username validation
   (regex, lowercased on input, inline error); sex `SegmentedControl` (Homme / Femme / Autre / —), birth
   date via `DateTimeInput` (T-002 — or `@react-native-community/datetimepicker` if T-002 chose it);
   « Enregistrer » → `useSettings.getState().set(patch)` → `Toast` → back. Avatar « Changer la photo »
   sheet: Prendre une photo / Choisir / Retirer.

## Acceptance criteria

- [ ] The header shows initials when no avatar is set (« TR » for « Thomas R. » — first letters of the first two words), the photo after picking one.
- [x] The workouts counter equals the number of completed, non-deleted workouts; the streak matches T-050's pill.
- [x] No follower/following counter, no « Suivre », no privacy toggle anywhere on the screen.
- [ ] Editing saves to `useSettings` and the header updates immediately on back.
- [x] Username input rejects « Thomas R » (uppercase/space) with the hint, accepts « thomas_r ».
- [ ] « Partager le profil » opens the system share sheet with the text card.
- [x] `totals` has a bun test; `bun run check` passes.

## Out of scope

- Dashboard cards → T-054. Calendar/history → T-055. Records → T-056. Measurements → T-060. Settings → T-110.

## Notes (filled by the implementer)

- Header uses a single workouts `Card` per the ticket (screen spec shows 3 counters); share text uses the ticket wording with `{{streak}}`; both action buttons are `secondary sm` per the ticket with a disabled ⚙️ until T-110; all 4 shortcuts render disabled until T-055/T-056/T-060; no ad marker (no ads, ever).
- Added `settings.link`, `src/domain/username.ts` (+ test) and `src/db/repo/stats.test.ts`; avatar photos copy to `documentDirectory/profile/avatar.jpg` reusing the exercise-photo pattern.
// TODO(visual): header initials tile vs photo, on-screen counter/streak values, edit→back header refresh, and the system share sheet all need a human eye on device.
// TODO(visual): confirm the single-counter Card and disabled-shortcuts row read well at font scale 1.3.
