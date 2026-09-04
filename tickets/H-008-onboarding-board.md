# H-008 · Onboarding to the board: intro slide mock, frequency chips and preview, app bar with step counter, cloud icon

- **Status:** doing
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-005, G-008, G-071, G-075
- **Spec:** `design/PRSET-Planche.dc.html` (search "Ton carnet d\x27entraînement", "Combien de séances par semaine", "Aperçu de ton graphique", "4/4"), `docs/screens/01-onboarding.md`
- **Estimate:** S

## Goal

Two onboarding screens do not match the design and the questionnaire app bar overlaps. Rebuild them from the board markup. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` before using it.

## Context you need

`src/app/onboarding/intro.tsx`, `src/components/onboarding/{FrequencyStep,FrequencyPreview,OnboardingShell}.tsx`, `src/app/onboarding/backup.tsx`, `src/components/ui/icons.tsx` (`IconCloud`), `src/theme/tokens.ts` (read).

## Implementation plan

1. Intro slide 1 mock = a mini set table card exactly as the board: three rows on a 30·flex·54·48·46 grid (gap 6): row 1 and row 2 completed (row tint `success` 8 %, index disc 24 veil, previous "80 × 8" caption 11 `t2`, KG field h38 r10 veil "82,5", REPS "8", 🏆 + green ✓ disc 28 with a 20-pt check), row 3 pending (values dimmed `t3`, empty 30-pt ring r10 hairline 1.5 at 30 %). Title 40 Cabinet Grotesk −2 %, body "Les charges de la dernière fois sont déjà là. Un tap sur ✓ et la série est dans l'histoire.", dots: active pill 22×6 white, others 6×6 at 30 %. Check slides 2 and 3 against the board too (read the markup after slide 1) and align them.
2. Frequency step: 96-pt/800 tabular number centred, micro caps "séances par semaine", then a row of 7 chips 42×52 r12 (veil 8 % + hairline; selected = white with ink text) for 1…7 — no −/+ stepper; below, the "Aperçu de ton graphique" card (veil, r12, padding 16): 7 bars 22 wide r6 (bars at/above the goal white, below at 22 % opacity), dashed goal line at the goal height, caption "Ligne pointillée = ton objectif. Barres sous l'objectif atténuées."; the preview updates with a spring on each tap; subtitle copy from the board.
3. App bar: ‹ 44 · progress track (flex, 4 pt, r99, veil 14 % with white fill) · step caption "n/4" 12 `t3` tabular on the same 56-pt row, then the title 16 pt below; verify with a screenshot that the bar no longer touches the button (G-075 claimed it; check the actual layout).
4. Backup step: `IconCloud` 64 in a 96-pt `c.s1` circle instead of the "☁︎" text glyph.

## Acceptance criteria

- [ ] `grep -n "Stepper" src/components/onboarding/FrequencyStep.tsx` → 0; `grep -n "☁" src/app/onboarding/backup.tsx` → 0.
- [ ] `grep -n "82,5\|80 × 8" src/app/onboarding/intro.tsx` ≥ 2 (or the mock lives in a `src/components/onboarding/IntroMock*.tsx`).
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
