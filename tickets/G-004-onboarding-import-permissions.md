# G-004 · Onboarding import and permissions screens to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/01-onboarding.md` lines 215-270
- **Estimate:** S

## Goal

Bring the import-source and permissions steps to the spec layout. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/onboarding/import.tsx`, `src/app/onboarding/permissions.tsx`, `src/app/import/index.tsx` (only the `from` param handling), `src/components/ui/{Card,Button,icons}.tsx`, `src/domain/enums.ts` (`ImportSource`).

## Implementation plan

1. `import.tsx`: "Non, je pars de zéro" (`onboarding.import.none`) is a third option card (`Card`, minHeight 56, caption weight) calling `goBackup`, not the dock primary; remove the primary dock button for this screen.
2. `import.tsx`: add a third source row `import.sources.file` (a CSV file) that pushes `/import` with `params: { source: 'file', from: 'onboarding' }`.
3. `import.tsx`: option rows use `Card` (radius 12, veil + hairline) instead of the hand-rolled `borderRadius: 16` style; the chevron is `<IconChevronRight size={20} color={c.t3} />`, not the "›" character; navigate with the object form `router.push({ pathname: '/import', params: { source, from: 'onboarding' } })` typed with `ImportSource`, no `as never`.
4. `src/app/import/index.tsx`: read `from === 'onboarding'` and, when the import finishes or is skipped, go to `/onboarding/backup`; when `from` is set render a ghost md `Button` `import.startFresh` that does the same.
5. `permissions.tsx`: the bell is `<IconBell size={64} />` inside a 96×96 circle (`radius.pill`, `c.s1`), not an emoji; while the system prompt is up the primary button shows `loading` (from G-001).

## Acceptance criteria

- [x] `grep -n "›\|🔔" src/app/onboarding/import.tsx src/app/onboarding/permissions.tsx` → 0 matches.
- [x] `grep -n "import.sources.file\|import.startFresh" src/app/onboarding/import.tsx src/app/import/index.tsx` ≥ 2 matches.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- OnboardingShell always renders a dock primary and is outside this ticket's scope, so import.tsx (no dock per spec 0.6) and permissions.tsx (primary needs `loading`) now render the same appbar/dock chrome inline instead of using the shell.
- import/index.tsx maps `from === 'onboarding'` to returnTo `/onboarding/backup` (progress "Continuer" already follows returnTo, no change needed there); the `›` in its own source rows is left as-is per the from-only scope fence.
- No new pure logic was added (one `from === 'onboarding'` ternary inline), so no new test was needed; `bun run check` green (525 pass, 0 fail).
- // TODO(visual): human eye on the 64/56 card heights, the 96-circle bell, and the spinner state while the OS prompt is up.
