# T-023 · Share image 3.11: 9:16 & 1:1 templates, save / share sheet / Instagram

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-021
- **Spec:** `specs/03-seance-logger.md` §3.11, `specs/08-social-partage.md` §8.5 (templates Story 9:16 et Post 1:1, fonds au choix, données cochables, logo discret), `specs/16-integration-strava.md` §16.9 (« Publier aussi sur Strava ? » proposed once on this screen — placeholder only here), `docs/ARCHITECTURE.md` §7 (share = image/file only)
- **Board:** celebration « Partager » CTA; the workout card visuals of "Résumé" for the data blocks
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

From the celebration or a workout's detail menu, the user generates a shareable image of the
workout — **Story 9:16** or **Post 1:1** — with a background choice (solid black · dark gradient
with the pink/periwinkle glow · one of the workout's photos), toggleable data (title, duration,
volume, records, top 3 exercises) and a discreet PRSET wordmark. Buttons: **Instagram Stories**
(when the app is installed), **Enregistrer** (to the photo library), **Partager** (system share sheet
— the primary path).

## Context you need

- Route `src/app/logger/share.tsx` with `workoutId` param; also reachable from the workout detail
  menu (T-051) and the home card menu (T-050).
- Data: `getWorkout(db, id)` tree; exercise names via `resolveExercise`; stats via
  `formatChrono`, `formatWeight(…, { tonnes: true })`; records: rows of `personal_records` for
  this `workoutId` (`listRecords` with the `workoutId` filter added in T-022, or from
  `pr_flags`).
- Rendering: use **@shopify/react-native-skia** (installed). Draw the template in a `Canvas` at
  the on-screen preview size, and for export render an offscreen surface at full resolution:
  `Skia.Surface.MakeOffscreen(1080, 1920)` / `(1080, 1080)`, draw with the same draw function
  (`drawTemplate(canvas, size, data, options)`), then `surface.makeImageSnapshot().encodeToBase64()`
  → write with `new File(Paths.cache, 'share', 'prset-<id>.png').write(bytes)` (expo-file-system
  SDK 57 `File`/`Directory`/`Paths` API; verify method names in `node_modules/expo-file-system/build/File.d.ts`).
  Alternative if Skia text layout is painful: `bunx expo install react-native-view-shot` and
  snapshot a hidden React view sized 1080×1920 (`captureRef(ref, { format: 'png', quality: 1 })`).
  Pick one, document it in Notes.
- Fonts in Skia: load `Inter-Bold`/`Inter-SemiBold` and `CabinetGrotesk-Medium` from the T-001
  assets with `useFonts` from Skia (`matchFont` fallback to system if not loaded).
- Save: `expo-media-library` `saveToLibraryAsync(uri)` (requests the add-only permission; the
  app.json plugin is configured). Share: `expo-sharing` `shareAsync(uri, { mimeType: 'image/png',
  dialogTitle })`. Instagram: iOS → `Linking.canOpenURL('instagram-stories://share')`, put the PNG
  on the pasteboard is not available in Expo without a native module → **minimal version**: open
  the share sheet pre-filtered is impossible, so on iOS simply `shareAsync` (Instagram appears in
  the sheet); on Android use the share sheet as well. Show the "Instagram Stories" button only when
  a native module for the pasteboard exists (`false` for now) — leave a `// TODO(native)` note.
- Tokens: `c` dark palette **always** (the image is dark regardless of app theme), `GLOW`,
  `GRADIENTS.party`, `GOLD` for the 🏆 chip, `type` sizes ×2.77 for 1080-px width.
- Background photo: the workout's `workout_photos[0]` when present, drawn cover-fit with a black
  40 % scrim for legibility.

## Implementation plan

1. `src/share/template.ts` (pure layout maths, tested): `layoutShare(format: 'story' | 'post',
   options, data) → Block[]` computing positions/sizes for the title, stat chips, records, exercise
   lines and wordmark on a 1080-wide canvas (story 1080×1920, post 1080×1080). Safe areas: story
   top 250 / bottom 300 px (Instagram UI), post 80 px margins.
2. `src/share/draw.ts`: `drawTemplate(canvas: SkCanvas, blocks, assets)` using Skia `drawRRect`,
   `drawText` / `Paragraph` (Skia paragraph API for wrapping), gradients for the "dark gradient"
   background, image for the photo background.
3. `src/app/logger/share.tsx`:
   - Preview `Canvas` (aspect ratio of the chosen format, max height 55 % of the screen).
   - `SegmentedControl` Story / Post; background `Chip`s: Noir · Dégradé · Photo (only if a photo
     exists); data `Toggle`s: Titre · Durée · Volume · Records · Top 3 exercices; defaults all on.
   - Buttons row (bottom third): « Enregistrer » (secondary), « Partager » (primary, lg).
   - Export pipeline: `exportShareImage(format, options) → uri` in `src/share/export.ts`
     (offscreen surface → PNG file in cache), reused by both buttons. Show a `Skeleton`/spinner
     while rendering (≤ 300 ms expected).
   - Toast « Image enregistrée » after saving; errors explained (permission refused → link to
     settings).
4. Strava prompt placeholder: below the buttons, when `!settings.stravaPromptShown` and Strava is
   not linked, render a small `Card` « Publier aussi sur Strava ? » with the text from
   `strava.publishBody`, buttons « Connect with Strava » (disabled until T-100; route to
   `/settings/integrations` when it exists) and « Plus tard » → `settings.set({ stravaPromptShown:
   true })`. This card is shown **once** (spec 16.9).
5. i18n: `share.title` ("Partager la séance"), `share.format.story/post`, `share.bg.black/gradient/
   photo`, `share.data.title/duration/volume/records/exercises`, `share.save`, `share.share`,
   `share.saved`, `share.permissionDenied` — FR then EN.

## Acceptance criteria

- [x] The preview updates live when switching Story/Post, background and each data toggle.
- [ ] « Enregistrer » writes a 1080×1920 (story) or 1080×1080 (post) PNG to the photo library and shows a toast; « Partager » opens the system share sheet with the same PNG.
- [x] Records are listed first with the 🏆 gold chip; long titles wrap, never overflow the safe areas (test `layoutShare` with a 60-char title and 8 exercises).
- [x] With a workout photo, the "Photo" background is available and drawn cover-fit under a scrim; without, the chip is absent.
- [x] The Strava card appears only once per install and only when Strava is not linked.
- [x] `src/share/template.test.ts` covers block positions for both formats and the "+ n autres" truncation.
- [x] `bun run check` passes.

## Out of scope

- Strava OAuth and publishing (T-100, T-101).
- Instagram Stories direct deep link with pasteboard (needs a native module — future).
- Routine sharing (T-034).

## Notes (filled by the implementer)

- Rendering via react-native-view-shot (STACK §4): the same `ShareCard` renders the preview (270/300 pt) and the full-size export view (1080 px) captured with `captureRef({format:'png', quality:1, result:'tmpfile'})` — no duplicated Skia text layout. Instagram button hidden with a `// TODO(native)` (no pasteboard module in Expo); the system sheet lists Instagram.
- Wired `Partager` from celebration, workout detail ⋯ menu and home card menu to `/logger/share?workoutId=`; Strava prompt gated on `!stravaConnected && !stravaPromptShown`, `Plus tard` persists the flag, Connect routes to `/settings/integrations` (placeholder until T-100).
- `bun run check` green (298 pass, 0 fail, 0 lint warnings). « Enregistrer »/« Partager » stays unticked: the PNG-in-library and share-sheet behaviour needs a device.
// TODO(visual): confirm on device — preview legibility (story 270×480), photo cover-fit + 40 % scrim, gold chips, wordmark, toast after save, share sheet content, Strava card shown once.
