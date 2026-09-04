# H-005 · Exercise media pipeline: free-exercise-db frames as thumbnails and animated page header

- **Status:** todo
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-023, G-025, G-060
- **Spec:** `specs/05-exercices.md` (vignette animée au tap, header média en boucle), `specs/15-catalogue-exercices.md` (media key + CDN + cache disque), `.agents/skills/expo-animation/SKILL.md`
- **Estimate:** M

## Goal

The catalogue has no GIF (media is null until a licence exists). Fill the media slot today with public-domain photos from free-exercise-db (Unlicense, 800+ exercises, two frames each: start and end position) and build the whole pipeline: a picture on the left of every exercise row that animates on tap, a looping animated header on the exercise page with a smooth open transition, disk cache, offline placeholder. A licensed GIF source later only changes the URL resolver. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` before using it.

## Context you need

new `scripts/build-media-map.ts` (fetches `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json`, matches our catalogue entries by normalised English name `en` — lower-case, strip accents/punctuation, synonyms table — plus a manual overrides file `src/catalog/source/media-map.json` for misses/ambiguities; writes the `media` field as `fedb:<Name>` into the built `src/catalog/catalog.json` through `scripts/build-catalog.ts`; prints mapped/unmapped counts), `src/lib/media.ts` (resolve `fedb:` keys to the two frame URLs `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<Name>/0.jpg` and `/1.jpg`; keep `EXPO_PUBLIC_MEDIA_BASE_URL` as an override for a future CDN), `src/components/exercises/{ExerciseThumb,ExerciseMedia,ExerciseRow}.tsx`, `src/app/exercise/[id].tsx`, `src/components/exercises/page/AboutTab.tsx`, `src/components/logger/ExerciseBlock.tsx` (thumb 40), `src/theme/motion.ts`, `expo-image` (`cachePolicy="disk"`, `Image.prefetch`), `src/app/settings/licenses.tsx` + `src/data/licenses.json` (attribution), `docs/STACK.md` row for the catalogue.

## Implementation plan

1. Build script + mapping: run it, commit `media-map.json` and the rebuilt catalogue; report the coverage in Notes (target ≥ 80 % of the 310 exercises; list the unmapped ones so the user can fix names). Custom exercises keep `media: null`.
2. `ExerciseThumb` (rows in the library, picker, logger blocks, detail blocks): 44×44 radius 12 (40 in the logger), shows frame 0 via `expo-image` with `cachePolicy="disk"`, `transition={200}`, initials placeholder until loaded and when unmapped/offline; tap → plays: crossfade between frame 0 and frame 1 every 600 ms for 3 s (Reanimated opacity on the UI thread, `EASE_IN_OUT`), then back to frame 0; `accessibilityLabel` `exercises.playMedia`.
3. `ExerciseMedia` (page header 16:9, radius 16): loops the two frames with a 500 ms crossfade every 1.2 s while the page is focused (`useIsFocused`), static on `reduceMotion`; the silhouette fallback stays when unmapped.
4. Open transition: from a row tap the page header `entering` = scale 0.94 → 1 + fade over 260 ms `EASE_OUT`, the row thumbnail gets the press-scale feedback; no shared-element library.
5. Prefetch: `Image.prefetch` frame 0 for the first 20 visible rows of the library and both frames when a page opens; never block the UI; failures are silent (placeholder).
6. Attribution: add "free-exercise-db — Unlicense (public domain), photos of the exercise catalogue" to the licences screen data.

## Acceptance criteria

- [ ] `python3 -c "import json;d=json.load(open(\"src/catalog/catalog.json\"));print(sum(1 for x in d if x.get(\"media\")))"` ≥ 240.
- [ ] `ls scripts/build-media-map.ts src/catalog/source/media-map.json`; `grep -n "fedb:" src/lib/media.ts` ≥ 1; `grep -n "cachePolicy=\"disk\"" src/components/exercises/ExerciseThumb.tsx src/components/exercises/ExerciseMedia.tsx` ≥ 2.
- [ ] `grep -n "free-exercise-db" src/data/licenses.json docs/STACK.md` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
