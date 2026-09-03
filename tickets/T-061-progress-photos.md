# T-061 · Progress photos 5.8: gallery, add, comparator slider, export

- **Status:** done
- **Epic:** E5 Body
- **Depends on:** T-060
- **Spec:** `specs/07-mesures-photos.md` §7.4 — **adapted**: unlimited photos and the comparator are free (`docs/ARCHITECTURE.md` §7) · `specs/08-social-partage.md` §8.3 (photos of progression are **always private**)
- **Board:** —
- **Screen spec:** `docs/screens/07-body.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

A chronological gallery of progress photos grouped by month, each tagged with date, pose (Face /
Profil / Dos) and the weight of that day when a weigh-in exists. Adding a photo takes it from the
camera or the library. Selecting two photos opens the comparator: side by side with a draggable central
slider, dates and weights overlaid, and an export button producing a PNG (optional PRSET watermark).
Photos never leave the device unless the user exports them.

## Context you need

- Repo (T-003 `measurements.ts`): `addProgressPhoto(db, { uri, takenAt, pose })` (auto-links `weightKg`
  via `weightOnDay`), `deleteProgressPhoto`, `listProgressPhotos`. Rows in `progress_photos`.
- Storage: copy picked files to `documentDirectory/progress/<id>.jpg` (`expo-file-system`); the row
  stores that URI. `driveFileId` is filled later by T-083 — never touch it here.
- Pose enum: `PHOTO_POSES` (`front` | `side` | `back`) → i18n `body.pose.front` « Face », `side`
  « Profil », `back` « Dos ».
- Export: render the comparison off-screen and capture it. Add `react-native-view-shot`
  (`bunx expo install react-native-view-shot`) — `captureRef(ref, { format: 'png', quality: 1 })` —
  then `expo-media-library` `saveToLibraryAsync(uri)` and/or `expo-sharing` `shareAsync(uri)`.
  Ask the photo-library permission just before saving, with an explanation sheet (T-005 pattern).
- Gesture: `react-native-gesture-handler` `Gesture.Pan()` + Reanimated shared value for the slider
  (`.get()`/`.set()`), 1:1 with the finger, `spring('ui')` only on release snapping (no snapping needed;
  just clamp).

## Implementation plan

1. i18n: `body.photos.title` « Photos de progression », `body.photos.add` « Ajouter une photo », `body.photos.empty` « Prends une première photo pour suivre ta transformation. », `body.photos.private` « Toujours privées. Jamais partagées automatiquement. », `body.photos.compare` « Comparer », `body.photos.selectTwo` « Sélectionne 2 photos », `body.photos.pose` « Pose », `body.photos.date` « Date », `body.photos.delete` « Supprimer la photo », `body.photos.export` « Exporter l'image », `body.photos.watermark` « Filigrane PRSET », `body.photos.saved` « Image enregistrée », `body.pose.*`.
2. `src/app/body/photos.tsx`:
   - `SectionList` by month (« Août 2026 »), 3-column grid of square thumbs (expo-image, `contentFit
     cover`, radius 12) with an overlay `micro` « 10 août · Face · 78,4 kg ».
   - Header note `caption t3` « Toujours privées… ». `Button primary` « Ajouter une photo » → `Sheet`:
     Prendre / Choisir → then pose `SegmentedControl` + date (default the photo's EXIF date if
     `exif.DateTimeOriginal` is available from the picker, else now) → save.
   - Selection mode: long-press a thumb → checkmarks; a bottom bar « Comparer (2) » enabled at exactly 2
     → `/body/compare?a=<id>&b=<id>`. Tap a thumb (not selecting) → full-screen viewer with
     « Supprimer » (`ConfirmDialog`).
3. `src/app/body/compare.tsx`:
   - Loads both photos (older = left). Container width W, height 4:3 or the photos' ratio; both images
     absolutely positioned full-size; the right image is clipped with `overflow: hidden` to
     `width: slider` (shared value), a 2-pt white handle line with a 32-pt grab circle.
   - Overlays: bottom-left « 12 juin · 82,1 kg », bottom-right « 10 août · 78,4 kg » (`Card level=2`
     chips).
   - Export row: `Toggle` « Filigrane PRSET » (small wordmark bottom-right), `Button` « Exporter
     l'image » → capture the comparison at the slider's current position → save to library + share
     sheet → `Toast`.
4. `src/lib/files.ts` (if not created by T-042): `copyToDocuments(uri, subdir, id)` and
   `deleteFile(uri)`; delete the file when a photo row is deleted.
5. Wire the « Photos de progression » row in `/body` (T-060).

## Acceptance criteria

- [x] Adding a photo from the library creates a row with the chosen pose/date and the weight of that day when one exists (verify by adding a weigh-in first).
- [x] The gallery groups by month newest first; the overlay shows date · pose · weight.
- [ ] Selecting exactly two photos enables « Comparer »; the slider follows the finger 1:1 without lag; dates/weights are shown for both.
- [ ] Export saves a PNG to the photo library and opens the share sheet; the watermark appears only when the toggle is on.
- [x] Deleting a photo removes the row (soft) and the file from the documents directory.
- [x] Nothing in this feature appears in the Accueil journal, workout detail or any share flow (privacy).
- [x] `bun run check` passes.

## Out of scope

- Drive upload of photo binaries → T-083. Encryption at rest (spec 07.4) → relies on iOS/Android app sandbox; documented in Notes.

## Notes (filled by the implementer)

- Gallery `/body/photos` (month sections, pose filter, FAB + add sheet with EXIF date pre-fill, viewer with pose/date edit), comparator `/body/compare?a=&b=` (older left, Pan + shared value clamped, chips, Δ caption, swap, watermark toggle in `settings.photoWatermark`), export reuses T-023 `captureShareImage`/`shareImage` + MediaLibrary save after a `permissions.photos` explainer; files live in `Documents/progress/` via `src/lib/files.ts`, `driveFileId` untouched (T-083). Reused the existing `photos.*` i18n namespace (only added `photos.deleted`, `photos.exportError`); grid uses plain section Views (SectionList has no `numColumns`); export captures the visible comparison (photos can't upscale to 1080×1350).
- `bun run check` green (328 pass, 0 fail, 0 lint warnings). Criteria 3–4 stay unticked: selection-at-2/disable logic, ordering, delta and watermark-conditional render are test/code-verified, but finger feel, PNG-in-library and the share sheet need a device (T-023 precedent).
// TODO(visual): on device — 3-column grid legibility, overlay text, slider 1:1 feel + rubber-band at edges, chip labels, watermark only when toggled, toast after export, share sheet content, viewer pose/date edits.
// TODO(visual): on device — add-sheet flow (camera + gallery, EXIF date, weight-of-day caption), permission explainer before each system prompt, delete removes row + file.
