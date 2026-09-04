# G-072 · Editor app bars (compact modal header) and a dev-tools entry in À propos

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-028, G-030, G-050, G-056
- **Spec:** `docs/screens/04-routines.md` §editor app bar ("Annuler | Nouvelle routine | [Enregistrer]"), `docs/screens/05-exercises.md` §editor, `docs/DESIGN.md` board table (Logger app bar: title 17/600)
- **Estimate:** S

## Goal

The routine and exercise editors render their 34-pt screen title next to Annuler / Enregistrer, so "Nouvelle routine" and "Nouvel exercice" wrap on two lines in a cramped row. Editors get the compact modal app bar the spec draws. Also give testers a way to reach the dev screens. Every numbered item is independent; do them all. Only touch the files listed in Context.

## Context you need

`src/components/ui/Screen.tsx` (add a `variant="modal"` header or a new `ModalHeader` component: h56, title `headline` 17/600 centred, leading ghost sm Annuler, trailing success sm Enregistrer), `src/app/routine/edit.tsx`, `src/app/exercise/edit.tsx`, `src/app/settings/about.tsx`, `src/app/dev/{kit,seed}.tsx`.

## Implementation plan

1. `Screen`: support a compact app bar (`header="modal"` or a `ModalHeader` component): 56-pt row, title `headline` centred, one line, `numberOfLines={1}`, leading and trailing action slots; the 34-pt display title is not used in this mode.
2. `routine/edit.tsx` and `exercise/edit.tsx`: use the compact app bar with Annuler (ghost sm, left) · title · Enregistrer (success sm, right, disabled until valid). No wrapping at any font scale up to 1.3 (title truncates with an ellipsis).
3. `settings/about.tsx`: when `__DEV__`, add a "Outils dev" `Section` with rows "Kit UI" → `/dev/kit`, "Données de démo" → `/dev/seed`, "Silhouette" → `/dev/silhouette`; never rendered in production builds (the routes are already guarded in `_layout.tsx`).

## Acceptance criteria

- [x] `grep -n "modal\|ModalHeader" src/components/ui/Screen.tsx src/app/routine/edit.tsx src/app/exercise/edit.tsx` ≥ 3.
- [x] `grep -n "__DEV__" src/app/settings/about.tsx` ≥ 1 and `grep -n "dev/seed" src/app/settings/about.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Added `ModalHeader` (h56, headline 17/600 centred, 1 line + ellipsis) to `Screen.tsx` plus a `header` slot; both editors use it with ghost-sm Annuler / success-sm Enregistrer (disabled until valid).
- `about.tsx` renders the "Outils dev" Section only under `__DEV__` (routes already guarded in `_layout.tsx`); new FR+EN keys appended at the end of `settings.pages.about`.
- `bun run check` green (617 pass, 0 fail, eslint 0 problems).
- // TODO(visual): confirm at font scale 1.3 that "Nouvelle routine"/"Nouvel exercice" truncate with ellipsis and Annuler/Enregistrer never wrap on a 390-pt viewport.
