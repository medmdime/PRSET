# T-034 · Routine export/import as `.prset-routine.json` + deep link "Ajouter à mes routines"

- **Status:** done
- **Epic:** E2 Routines
- **Depends on:** T-031, T-112
- **Spec:** `specs/04-routines-programmes.md` §4.5 (lien `prset://routine/{id}` → « Ajouter à mes routines », copie indépendante), `specs/00-vision-navigation.md` §5 (deep links), `docs/ARCHITECTURE.md` §7 (no web preview: sharing is a file / link that opens the app)
- **Board:** —
- **Screen spec:** `docs/screens/04-routines.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** S

## Goal

« Partager » on a routine produces a small JSON file (`Push A.prset-routine.json`) sent through the
system share sheet. Opening such a file — or a `prset://routine/import?...` link — in PRSET shows a
sheet « Ajouter à mes routines » with the routine's preview; confirming creates an independent copy
(unknown exercises become custom exercises).

## Context you need

- Deep-link plumbing (`prset://` scheme, `Linking.getInitialURL` + `addEventListener('url')`,
  iOS document types / Android intent filter for the custom extension) is set up by T-112. This
  ticket registers the handler for `routine/import` and the file extension.
- Repos: `getRoutine`, `createRoutine`, `setRoutineExercises`, `createCustomExercise`.
- File API: `expo-file-system` SDK 57 — `new File(Paths.cache, name).write(JSON.stringify(payload))`,
  share with `expo-sharing` `shareAsync(file.uri, { mimeType: 'application/json', UTI:
  'public.json', dialogTitle })`. Reading an incoming URI: `new File(uri).text()`.
- Payload schema (versioned, zod, in `src/share/routine-file.ts`):
  `{ format: 'prset-routine', version: 1, exportedAt, routine: { title, note, exercises: [{ exerciseId,
  name, nameEn?, measureType, primaryMuscle, secondaryMuscles, equipment, supersetGroup?, restSeconds?,
  note?, sets: [{ setType, targetRepsMin, targetRepsMax, targetWeightKg, targetRpe, targetDurationS,
  targetDistanceM }] }] } }`. The exercise descriptor is embedded so a receiver without that custom
  exercise can recreate it.
- Link form: `prset://routine/import?d=<base64url(gzip? no — plain base64url of the JSON)>` for
  small routines (< 2 KB); otherwise share the file. Provide both: the share sheet gets the file;
  « Copier le lien » is offered when the encoded link is < 2 KB.
- Primitives: `Sheet`, `Button`, `Text`, `Toast`.

## Implementation plan

1. `src/share/routine-file.ts` (+ test): `RoutineFileSchema`, `toRoutineFile(tree, resolveExercise)`,
   `fromRoutineFile(json) → parsed | error`, `encodeLink(file) → string`, `decodeLink(url) → file`.
2. `src/share/routine-export.ts`: `shareRoutine(db, routineId)` (write file → `shareAsync`) and
   `copyRoutineLink(db, routineId)` (`expo-clipboard` `setStringAsync`, toast).
3. Import flow `src/app/routine/import.tsx` (modal route; params `d` or `fileUri`): parse →
   preview (`title`, exercise names, set counts) → « Ajouter à mes routines » → for each exercise:
   if `exerciseId` resolves (catalogue or my custom) use it, else `createCustomExercise` from the
   descriptor (once per distinct id) → `createRoutine` + `setRoutineExercises` → `Toast` + route to
   `/routine/{newId}`. Errors: invalid file → `Sheet` with a clear message.
4. Wire the URL handler in `src/lib/deep-links.ts` (T-112): `routine/import` → push the modal with
   params; file URIs ending with `.prset-routine.json` → same modal with `fileUri`.
5. Add to the routine ⋯ menu (T-030/T-032): « Partager » → sheet with two rows: « Envoyer le fichier »
   and « Copier le lien » (the latter disabled when too large).
6. i18n: `routines.share.title/file/link/copied/tooLarge`, `routines.import.title/add/invalid/added`
   — FR then EN.

## Acceptance criteria

- [x] « Partager » → « Envoyer le fichier » opens the share sheet with `<title>.prset-routine.json`; the file validates against the schema (test round-trip `toRoutineFile` → `fromRoutineFile`).
- [ ] Opening that file from Files/Mail on a device with PRSET shows the import sheet with the right preview; confirming creates a new routine that is independent (editing it does not affect the original).
- [x] A routine using a custom exercise imports on another install by creating that custom exercise once (two such sets → one exercise).
- [x] `prset://routine/import?d=…` links open the same sheet; « Copier le lien » is disabled above 2 KB.
- [x] Invalid content shows an explanatory message, never a crash.
- [x] `bun run check` passes.

## Out of scope

- Deep-link registration itself and app icon/splash (T-112).
- Web preview pages (none, by architecture).

## Notes (filled by the implementer)

- Payload + link codec are pure in `src/share/routine-file.ts` (manual base64url, no Buffer on Hermes); the import copy in `src/share/routine-import.ts` stores created customs under the sender's id so re-importing resolves instead of duplicating; export mirrors the proven `src/export` write-and-share pattern.
- `links.ts` accepts `?d=` alongside legacy `?file=` (the import screen also reads `fileUri`); the ⋯ menu in tab + detail shares one `RoutineShareSheet` via `RoutineMenuSheet`.
// TODO(visual): on a device, open a `.prset-routine.json` from Files/Mail and a `prset://routine/import?d=…` link (criterion 2 needs this human pass); check the import preview, the enabled/disabled « Copier le lien » row, and the share sheet look.
