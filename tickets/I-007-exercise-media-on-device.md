# I-007 · Exercise GIFs and thumbnails do not show on the phone

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** H-011
- **Spec:** `docs/STACK.md` (expo-image), `src/lib/media.ts`
- **Estimate:** S

## Goal

On the simulator the GymVisual GIF (exercise page header) and JPG thumbnails load; on the user's iPhone 15 Pro
nothing shows. Make the pipeline robust and observable: correct URLs for every media key, disk cache, a clear
error fallback, and a dev diagnostic screen that shows the resolved URL and the load result so the user can
report it.

## Context you need

`src/lib/media.ts` (`mediaUrl`, `gv:` / `fedb:` keys, `EXPO_PUBLIC_MEDIA_BASE_URL`), `src/components/exercises/ExerciseMedia.tsx`,
`src/components/exercises/ExerciseThumb.tsx`, `src/app/dev/` (add `media.tsx`), `src/app/settings/about.tsx` (dev tools rows),
`app.config.ts` (check no ATS restriction blocks `raw.githubusercontent.com`), `scripts/catalog/*` (how `media` keys are produced).

## Implementation plan

1. Unit tests in `src/lib/media.test.ts`: `mediaUrl('gv:0001-abcd', 'gif')` and `'thumb'` produce the exact raw GitHub
   URLs (`videos/<key>.gif`, `images/<key>.jpg` — confirm the folder names against the dataset README in the catalog script);
   unknown keys → null; keys with spaces/uppercase are encoded.
2. `ExerciseMedia` / `ExerciseThumb`: `expo-image` `cachePolicy="memory-disk"`, `transition={150}`, `onError` → fall back to
   the initials tile and, in `__DEV__`, `console.warn('[media]', url, error)`; never leave a blank square.
3. Dev diagnostic `src/app/dev/media.tsx` (reachable from Réglages › À propos › Outils dev, `__DEV__` only): shows the
   base URL in use, the first 3 catalogue keys, their resolved URLs, loads them and prints ok / error + status.
4. Prefetch the thumbnails of the exercises of the active workout when the logger opens (`Image.prefetch`, best-effort).

## Acceptance criteria

- [x] `grep -n "gv:" src/lib/media.test.ts | wc -l` ≥ 2.
- [x] `grep -n "onError" src/components/exercises/ExerciseMedia.tsx src/components/exercises/ExerciseThumb.tsx | wc -l` ≥ 2.
- [x] `ls src/app/dev/media.tsx` exists and `grep -n "dev/media" src/app/settings/about.tsx` ≥ 1 (add the i18n key `settings.pages.about.devMedia` FR+EN).
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- `mediaUrl`: `gv:` ids are now percent-encoded (spaces → %20, case preserved for GitHub paths); unknown `scheme:` prefixes and blank keys → null so the initials tile renders instead of a broken CDN request. Folder names kept as `videos/` + `images/` per `docs/STACK.md`/H-011 (no dataset README vendored in the repo to re-confirm against).
- Both media components use `cachePolicy="memory-disk"` + `transition={150}`, log `console.warn('[media]', url, error)` in `__DEV__` on error, and keep the silhouette/initials fallback — never a blank square. `app.config.ts` sets no `NSAppTransportSecurity`, so default ATS (HTTPS ok) does not block `raw.githubusercontent.com`.
- New `__DEV__`-only `/dev/media` screen (About › Outils dev, i18n `settings.pages.about.devMedia` FR+EN) shows both base URLs, the first 3 catalogue keys with resolved URLs, and per-URL prefetch ok/error. The logger warms the active workout's thumbs once per workout id (best-effort).
- // TODO(visual): on the iPhone 15 Pro, open Réglages › À propos › Outils dev › Médias and confirm each row reports ok, then check one exercise page header GIF and one list thumbnail render.
- Superseded 2026-10-05 (M-035, owner decision): the remote `gv:` / `fedb:` media and their URL resolver were removed. Exercise pictures are now bundled SVG illustrations (bryllim/workout-guide, CC BY-SA 4.0), keys `wg:<slug>` — see `docs/STACK.md` §2 "Exercise media". The translated steps of H-011 are kept in `src/catalog/source/i18n-steps.json`.
