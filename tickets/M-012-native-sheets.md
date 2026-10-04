# M-012 · Details and editors open as native sheets over where you were

- **Status:** done
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-011
- **Spec:** `docs/MOTION.md` §4, `docs/STRONG-PARITY.md`, `docs/ROUTES.md`
- **Estimate:** L

## Goal

Strong opens every detail and editor as a card over the current screen: ✕ on the left, title in the centre, one
action on the right, sub-pages pushed inside the card. PRSET uses the same pattern with the platform's sheet, so
swipe-to-dismiss, the grabber, detents and the background scale are the system's.

## Context you need

`src/app/_layout.tsx` (root stack, `nativeHeaderOptions`), `src/components/navigation/native-header.ts`,
`node_modules/react-native-screens/lib/typescript/types.d.ts` (`presentation: 'formSheet' | 'pageSheet' | 'modal'`,
`sheetAllowedDetents`, `sheetGrabberVisible`, `sheetCornerRadius`; **on Android `formSheet` does not support a
nested stack** — verified in the type comments), `docs/ROUTES.md`.

## Implementation plan

1. `src/components/navigation/sheet-options.ts`: `sheetOptions(kind)` returning the stack options for
   `'detail'` (large detent, grabber), `'fit'` (fits content, then large) and `'stack'` (a modal that hosts its own
   nested stack). iOS: `pageSheet`/`formSheet`. Android: `modal` for `'stack'` (nested stacks), `formSheet` for the
   two others. Corner radius = `radius.sheet`, background = `c.bg`. One place, documented, no per-route variations.
2. A compact sheet header (✕ left, title, optional right action) from native header options; inside a `'stack'`
   sheet, sub-pages get the native back chevron.
3. Present as sheets:

   | Route | Kind | Opened from |
   |---|---|---|
   | `exercise/[id]` | detail | exercises list, template preview, session exercise name |
   | `routine/[id]` (template preview) | fit | Séance template card |
   | `workout/[id]` | detail | Historique card |
   | `settings/*` | stack | Profil gear |
   | `profile/edit` | detail | Profil header row |
   | `profile/calendar` | detail | Historique header action |
   | `body/*` | stack | Profil ruler |

4. A sheet opened above the session overlay (exercise page from a set table) must appear above it and return to it.
5. Dismiss rules: swipe down or ✕ closes; an editor with unsaved changes asks first (existing guards).
6. Small confirmations stay native alerts (K-009); nothing in this ticket draws a custom centred card.

## Acceptance criteria

- [x] The seven routes above open as sheets on iOS; on Android each opens as a sheet or a modal and is fully usable.
- [x] Settings sub-pages push inside the sheet and the sheet closes from any depth with ✕.
- [x] No route presents a sheet with options written inline — all go through `sheetOptions`.
- [x] `ids.sheet.close` and each sheet's right action have ids.
- [x] `docs/ROUTES.md` lists the presentation of every route; `docs/MOTION.md` §4 checklist ticked.
- [x] Verified on an iOS simulator screenshot per sheet kind (paths in Notes) or // TODO(visual) with the reason.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- `src/components/navigation/sheet.tsx`: `sheetOptions('detail' | 'stack')`, `SheetCloseButton` (`whole` closes a stack
  sheet from any page), `SheetBackground` (the sheet's own copy of the app background). Nine routes use it: the seven of
  the table plus the exercise picker and the routine import, which had the same options written inline.
- `body/*` got its own nested stack (`body/_layout.tsx`), like settings, so the measurement pages push inside the sheet.
- The exercise page is always a sheet now: the `?modal=1` parameter is gone.
- **No `fit` kind.** The routine preview was tried as a `formSheet` with detents: the sheet, grabber and header were right
  but the scroll area between the header and the start button rendered blank (react-native-screens 4.26). It is a full
  sheet like the others; the plan's short sheet is dropped rather than shipped half-working.
- Looked at on a dedicated simulator (`PRSET-E2E`, iPhone 17 Pro, iOS 26.5, demo data) with throwaway Maestro flows:
  settings list → units page → ✕ from depth one; measurements; workout detail → exercise above it → back to the workout;
  routine preview → exercise above it; exercise from the list. On the Pixel 9 emulator: settings and its units page.
  Screenshots are not committed (reference set: M-033).
- Android: the ✕ of a stack sheet's first page renders as the platform back arrow, and the right-hand ✕ of sub-pages does
  not show; the system back button closes one level, which is the platform convention. Left as is.
- Ids: `sheet-close`, `sheet-menu` (⋯ of the workout, routine and exercise sheets), `sheet-save` / `sheet-cancel` (profile editor).
- Seen and left to their tickets: the four stat tiles of the workout detail collide on one line (M-014); the first rows of
  the exercises list overlap on Android (M-016).
