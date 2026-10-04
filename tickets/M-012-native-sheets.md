# M-012 · Details and editors open as native sheets over where you were

- **Status:** todo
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

- [ ] The seven routes above open as sheets on iOS; on Android each opens as a sheet or a modal and is fully usable.
- [ ] Settings sub-pages push inside the sheet and the sheet closes from any depth with ✕.
- [ ] No route presents a sheet with options written inline — all go through `sheetOptions`.
- [ ] `ids.sheet.close` and each sheet's right action have ids.
- [ ] `docs/ROUTES.md` lists the presentation of every route; `docs/MOTION.md` §4 checklist ticked.
- [ ] Verified on an iOS simulator screenshot per sheet kind (paths in Notes) or // TODO(visual) with the reason.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
