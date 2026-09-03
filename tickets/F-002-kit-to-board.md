# F-002 · Kit realignment to the board: screen title, radii, buttons, cards, margins

- **Status:** done
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** F-001
- **Spec:** `docs/DESIGN.md` §"Board values (2026-09-03)" — the table is the contract; `docs/audits/2026-09-03-mid-session-audit.md` §9
- **Board:** `design/PRSET-Planche.dc.html` — screens "3.1 Hub", "3.2 Logger"; `design/ds-components-core.mjs` (buttons, cards)
- **Estimate:** M

## Goal

The app looks like the board. Every screen is assembled from `Text`, `Screen`, `Button`, `Card`,
so changing the tokens and these four files snaps the whole app to the board without touching screens.
After this ticket the hub renders: Cabinet Grotesk title at 34, a white CTA with 8-pt corners, a veil
secondary button with an inset hairline, cards with 12-pt corners, 20-pt margins.

## Context you need

- Read `src/theme/tokens.ts`, `src/components/ui/{Text,Screen,Button,Card}.tsx`, `src/theme/fonts.ts`.
- The display font is already loaded (`fonts.display = 'CabinetGrotesk-Medium'`) and never used.
- Where `docs/DESIGN.md` and the board disagree, the board wins (rule added to DESIGN.md).
- Do NOT restyle individual screens in this ticket. If a screen hardcodes a radius or a font size
  that now differs from the kit, leave it for F-009/F-010, except the hub (`src/app/(tabs)/workout.tsx`)
  which is the reference screen and must match the board at the end of this ticket.

## Implementation plan

1. `src/theme/tokens.ts`
   - `type`: add
     `screenTitle: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, letterSpacing: -0.68 }`,
     `cta: { fontFamily: fonts.sansBold, fontSize: 17, lineHeight: 22, letterSpacing: -0.68 }`,
     `button: { fontFamily: fonts.sansSemiBold, fontSize: 15, lineHeight: 20, letterSpacing: -0.3 }`,
     `timer: { fontFamily: fonts.sansBold, fontSize: 22, lineHeight: 26, letterSpacing: -0.44, fontVariant: ['tabular-nums'] }`.
   - `radius`: add `cta: 8, ghost: 4, card: 12, control: 12, row: 10` (keep the existing keys).
   - `screenMargin = 20`. Add `loggerMargin = 16`.
   - Add `tabBar` colour token: dark `rgba(18,18,20,0.9)`, light `rgba(255,255,255,0.9)`.
   - Add `withAlpha(hex, alpha)` if F-001 did not.
2. `Text.tsx`: expose the four new variants.
3. `Screen.tsx`: title uses `variant="screenTitle"`; header padding: top `insets.top + 8`, bottom 14;
   horizontal margins `screenMargin` (20). Accessory slot stays on the right, vertically centred on
   the title. The `fixed` mode must also apply `contentContainerStyle`.
4. `Button.tsx`
   - heights: `lg` 56, `md` 48, `sm` 36;
   - radius: `ghost` and `destructive` → `radius.ghost` (4) at every size; every other variant →
     `radius.cta` (8) for `lg`/`md`, `radius.control` (12) for `sm`;
   - `secondary` = background `c.s1`, hairline border `c.line` (inset look), no shadow;
   - `ghost` keeps the `c.edge` border but at `StyleSheet.hairlineWidth`, not ×2;
   - text: `lg` → `cta`, `md` → `headline`, `sm` → `button`;
   - haptics through `src/lib/haptics.ts`, not `expo-haptics` directly; press scale stays 0.97 with `spring('ui')`.
   - optional `leading` glyph stays (the hub passes `↺` for "Répéter" → replace by the `repeat` icon added in F-003; until then keep the glyph).
5. `Card.tsx`: radius `radius.card` (12); padding 16; hairline `c.line`; light shadow unchanged.
6. Hub `src/app/(tabs)/workout.tsx` + `src/components/logger/InProgressCard.tsx` +
   `src/components/routines/RoutineCard.tsx`: primary CTA `lg`, "Répéter" `secondary` `md`,
   routine card title `hSm`, exercise list `caption` `t3` one line, footer `caption` `t3` + Démarrer
   `secondary` `sm`. Section label "Mes routines" stays `micro` `t3`.
7. `docs/DESIGN.md`: nothing to add (the table is already there); if you change a value, change the table.

## Acceptance criteria

- [x] `grep -rn "variant=\"screenTitle\"" src/components/ui/Screen.tsx` matches; `grep -rn "fonts.display" src/theme/tokens.ts` shows it used by `screenTitle`.
- [x] `Button`: a test-free check — `grep -n "radius\." src/components/ui/Button.tsx` shows `radius.cta`, `radius.ghost`, `radius.control` and no `radius.lg`.
- [x] `Card` uses `radius.card`; `grep -rn "radius.lg" src/components/ui` → 0 matches.
- [x] `screenMargin` is 20; the logger list uses `loggerMargin` 16 (`src/app/logger/index.tsx`).
- [ ] The hub screenshot (human, simulator) matches the board 3.1: title in Cabinet Grotesk, CTA corners visibly squarer than before, "Répéter" is a veil not an outline. `// TODO(visual)` note in Notes.
- [x] `bun run check` passes with 0 warnings.

## Out of scope

- Tab bar, logger header, rest banner → F-004. Kit component defects (Stepper, Segmented, Sheet, Field, Toggle, Toast, icons) → F-003.

## Notes (filled by the implementer)

- Tokens now carry the board contract (screenTitle/cta/button/timer, radii cta/ghost/card/control/row, screenMargin 20, loggerMargin 16, tabBar); Button/Screen/Card read only those, hub changed to lg primary + secondary md Répéter and hSm routine titles.
// TODO(visual): human check on simulator that hub 3.1 matches the board — Cabinet Grotesk 34 title, squarer white CTA (r8), Répéter as veil + hairline, cards r12, margins 20.
- ConfirmDialog radius.lg → radius.card (kept outside ticket scope minimal) so `radius.lg` is 0 in ui; InProgressCard hardcoded r16 → radius.card. No screen restyled beyond the hub reference.
- Unticked: hub screenshot (human) — cannot see the simulator.
