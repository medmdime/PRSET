# M-018 · Soutenir tab (where Strong has its store)

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-011
- **Spec:** `docs/STRONG-PARITY.md` §8, `docs/screens/09-support-import-backup.md`, T-091, G-052
- **Estimate:** S

## Implementation plan

1. The fifth tab hosts the existing support screen as a tab root (no back button, native title or the hero —
   choose the one that matches the board and say which in Notes).
2. Content order: what PRSET is (free, open source, no ads, nothing locked) · the three one-time amounts
   (5 € · 10 € · 20 €, store-localised prices, static fallback) · Buy Me a Coffee link · "view the source" link ·
   restore purchases · thanks state for supporters.
3. `settings/support` and the onboarding step reuse the same component; the settings row and the sheet's
   "Soutenir" action switch to this tab instead of pushing a second copy.
4. The home support card (if still shown on Historique) links here. Nothing anywhere reads `supporterTier` to
   unlock or hide a feature — add a test that greps `src/` for such a branch.
5. Without RevenueCat keys (development, forks) the screen renders with fallback prices and the purchase buttons
   explain that purchases are not configured — no crash, no spinner forever.

## Acceptance criteria

- [ ] One support component, three entry points (tab, settings, onboarding).
- [ ] No ad, no subscription wording, no locked feature (test).
- [ ] Renders without keys; purchase flow unchanged with keys (code path unchanged, stated in Notes).
- [ ] FR + EN strings, ids, screen spec updated.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
