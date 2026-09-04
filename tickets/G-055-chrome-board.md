# G-055 · Chrome to the board: tab bar blur and shadow, centre label tone, toast radius and inset, Field s2 and type, Chip s2

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/DESIGN.md` board table (Tab bar, Centre tab, Toast), §Materials
- **Estimate:** S

## Goal

Snap the shared chrome to the board values. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/navigation/{AppTabBar,TabCenterButton}.tsx`, `src/components/ui/{Toast,Field,Chip}.tsx`, `src/theme/tokens.ts` (read).

## Implementation plan

1. `AppTabBar.tsx`: blur `intensity={24}`. `TabCenterButton.tsx`: `shadowRadius: 24` (0 8 24 rgba(0,0,0,.5)); inactive "Séance" label tone `t3`.
2. `Toast.tsx`: `borderRadius: 14`; host `left/right: screenMargin`.
3. `Field.tsx`: input wrap `c.s2` (control veil); the input text style spreads `type.body` (no `fontSize: 16` literal).
4. `Chip.tsx`: unselected background `c.s2` (not transparent); check the selected state still reads.

## Acceptance criteria

- [x] `grep -n "intensity={24}" src/components/navigation/AppTabBar.tsx` = 1; `grep -n "shadowRadius: 24" src/components/navigation/TabCenterButton.tsx` = 1.
- [x] `grep -n "fontSize: 16" src/components/ui/Field.tsx` → 0; `grep -n "borderRadius: 14" src/components/ui/Toast.tsx` = 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Blur 24 / shadow 0-8-24 + inactive "Séance" tone t3 per board Tab bar / Centre tab rows; Toast radius 14 with host insets via screenMargin token (board wins over radius.card 12).
- Field wrap moved to c.s2 veil and input text now spreads type.body (fontSize 16 literal removed); Chip unselected uses c.s2 so selected white-disc state still reads.
- No new pure logic, so no new test; `bun run check` green (lint clean, 561 pass / 0 fail). Visual confirmation of blur/shadow/tone on device left to a human eye.
