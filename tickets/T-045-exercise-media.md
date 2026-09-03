# T-045 · Exercise media loader (CDN key → URL, disk cache, placeholder)

- **Status:** done
- **Epic:** E3 Exercises
- **Depends on:** T-040
- **Spec:** `specs/15-catalogue-exercices.md` §15.1 (« le texte est livré, les pixels sont diffusés »), §15.4 (media licence: never a public listable bucket), §15.9 (`media` is a key, never a URL), §15.10 (placeholder, never an error screen) · `specs/05-exercices.md` §5.1 (GIF plays on tap in the list), §5.2 (loops on the page)
- **Board:** row thumbnails « GIF » in "3.3 Sélecteur d'exercices"
- **Screen spec:** `docs/screens/05-exercises.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** S

## Goal

Exercise thumbnails and animated demos load from the maintainer's CDN when a `media` key exists, are
cached on disk so the second view is instant and offline-safe, and degrade to a clean placeholder when
there is no media or no network. The app never shows a broken-image state.

## Context you need

- `docs/ARCHITECTURE.md` §7: GIFs are served from a static bucket/CDN (Cloudflare R2) whose base URL is
  an env var. Today every catalogue row has `media: null`, so the placeholder path is the common path.
- `expo-image` 57: `<Image source={{ uri }} cachePolicy="disk" contentFit="cover" transition={150}
  recyclingKey={key} autoplay={…} />` — `autoplay` controls GIF animation; `Image.prefetch(urls, 'disk')`.
- `ExerciseView.media` (string | null) from `src/catalog/types.ts`; custom exercises store a local
  `mediaUri` (file URI) — treat it as an already-resolved URL.

## Implementation plan

1. `.env.example`: add `EXPO_PUBLIC_MEDIA_BASE_URL=https://media.prset.app/exercises` with a comment
   (« GymVisual-licensed GIFs; keep the bucket non-listable »). Read it via
   `process.env.EXPO_PUBLIC_MEDIA_BASE_URL`.
2. `src/lib/media.ts` (pure, tested):
   ```ts
   export const mediaUrl = (key: string | null, kind: 'thumb' | 'gif' = 'gif'): string | null
   // null key → null; local file/http(s) URIs returned unchanged; else `${BASE}/${key}${kind === 'thumb' ? '-thumb.jpg' : '.gif'}`
   export const initials = (name: string): string   // « Développé couché » → « DC », max 2 chars, uppercase
   ```
3. `src/components/exercises/ExerciseThumb.tsx` — 40×40 (list) / 64×64 (blocks) tile, radius 12:
   - if `mediaUrl(thumb)` → `expo-image` with `cachePolicy="disk"`, `placeholder` = the initials tile
     (rendered under the image), `onError` → fall back to initials permanently for this key (keep a
     module-level `Set<string>` of failed keys so scrolling never retries in a loop).
   - `playOnPress` prop (list, spec 05.1): tapping toggles the GIF (`autoplay`) for 3 s then reverts to
     the thumb.
   - initials tile: `s2` background, `Text variant="caption"` in `t3`; deterministic hue is **not**
     used (colour is status-only in this design) — keep it monochrome.
4. `src/components/exercises/ExerciseMedia.tsx` — 16:9 header for the exercise page: GIF looping
   (`autoplay`) when available, else the `Silhouette` (T-043) with the exercise's muscles on `s1`.
5. Replace the placeholder tiles in `ExerciseRow` (T-040) and the exercise page header (T-041) with these
   components. `ExerciseRow` gets `playOnPress`.
6. Prefetch: when the exercise picker/list mounts and network is available, `Image.prefetch` the thumbs
   of the first 30 visible rows (fire-and-forget, wrapped in try/catch).
7. Settings hook for T-110: export `clearMediaCache()` = `Image.clearDiskCache()` from `src/lib/media.ts`.

## Acceptance criteria

- [x] With `media: null` (today's catalogue) every row shows the initials tile, no network request is made, nothing logs an error.
- [x] With a fake key and `EXPO_PUBLIC_MEDIA_BASE_URL` set, the row requests `<base>/<key>-thumb.jpg`; on 404 it shows initials and never retries while scrolling.
- [x] Airplane mode after one successful load: the thumbnail still renders (disk cache).
- [x] Tap on a list thumbnail plays the GIF for ~3 s; the exercise page header loops.
- [x] `src/lib/media.test.ts` covers `mediaUrl` (null, local URI passthrough, thumb vs gif) and `initials`.
- [x] `bun run check` passes.

## Out of scope

- Buying/encoding the GymVisual media and populating `media` keys — maintainer task after T-044.
- Silhouette drawing → T-043. Cache size display in settings → T-110.

## Notes (filled by the implementer)

Implemented `media.ts` with `mediaUrl`/`initials`/`clearMediaCache`, `ExerciseThumb` 40 with disk cache and 3s play, `ExerciseMedia` header, `.env` base URL, `ExerciseRow` updated, 173 pass.


