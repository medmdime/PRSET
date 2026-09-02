# T-0xx · <Title>

- **Status:** todo | doing | blocked | done
- **Epic:** <E0 Base · E1 Logger · E2 Routines · E3 Exercises · E4 Stats · E5 Body · E6 Onboarding/Import · E7 Sync · E8 Monetisation · E9 Strava · E10 Settings/Polish>
- **Depends on:** T-0xx, T-0yy
- **Spec:** `specs/03-seance-logger.md` §3.4, `specs/13-maquettes-logger.md` §13.3
- **Board:** section "3.2 · Logger — timer de repos en cours"
- **Estimate:** S | M | L

## Goal

One paragraph: what exists when this ticket is done, from the user's point of view.

## Context you need

- Bullet list of files to read first and the decisions already made (link docs sections).
- What NOT to do (scope fence).

## Implementation plan

1. Numbered steps, each naming the file(s) to create/modify.
2. Data: repository functions to add (`src/db/repo/…`) with signatures.
3. Domain: pure functions to add/use (`src/domain/…`).
4. UI: components and routes, referencing the anatomy in `docs/DESIGN.md`.
5. i18n keys to add (FR then EN).

## Acceptance criteria

- [ ] Concrete, checkable statements ("Tapping ✓ on a set turns the row green, fires light haptic, starts the timer").
- [ ] `bun run check` passes.
- [ ] Tests added for new pure logic: `src/…/….test.ts`.

## Out of scope

- Explicit list, each pointing to the ticket that owns it.

## Notes (filled by the implementer)

-
