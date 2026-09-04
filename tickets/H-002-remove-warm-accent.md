# H-002 · Remove the Warm Sand accent: active tab and every GOLD usage become ink/paper

- **Status:** done
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** —
- **Spec:** `docs/DESIGN.md` §palette, board table (Tab bar labels `t3` / `nav` active)
- **Estimate:** XS

## Goal

The user wants the orange/gold accent gone: the active tab reads in black (light) / white (dark), like the rest of the monochrome register. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` before using it.

## Context you need

`src/theme/tokens.ts` (`nav`, `GOLD`), every file returned by `grep -rn "GOLD\|tone=\"nav\"\|c\.nav" src`, `docs/DESIGN.md`.

## Implementation plan

1. `tokens.ts`: `nav` = `t1` in both palettes (dark `#FFFFFF`-family t1, light ink); keep the token name so callers do not change.
2. Every `GOLD` usage (done-screen disc, celebration chips, share card, streak chip if tinted) becomes the primary ink/paper surface (`c.primary` with `c.ink` text); the 🏆 emoji stays. Delete the `GOLD` export when nothing uses it.
3. `docs/DESIGN.md`: one line under the board table: "No warm accent since 2026-09-04: the active tab uses t1."

## Acceptance criteria

- [ ] `grep -rn "GOLD\|#D9C58B\|#8A6D1F\|#F2B92C" src` → 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Delivered inside H-019 (the OpenCode run for this ticket died at start on "database is locked" and its empty branch was merged as a no-op). `nav` = t1 in both palettes, `GOLD` deleted, disc / PR badge / confetti are ink-paper.
- Criterion 1 stays unticked on purpose: `grep` still finds `#F2B92C` once — the 15 kg plate colour in the plate palette (IWF standard), which is a fact of the plate calculator, not an accent.
