# Contributing to PRSET

1. Read `docs/ARCHITECTURE.md`, `docs/CONVENTIONS.md`, `docs/DESIGN.md`.
2. Pick a ticket in `tickets/INDEX.md` (status `todo`, dependencies `done`).
3. Branch `ticket/T-0xx-short-name`, implement, `bun run check`, open a PR titled `T-0xx: …`.
   What to test and where: `docs/TESTING.md`.
4. Data contributions: edit `src/catalog/source/*.json`, run `bun run catalog:build`, make sure
   `bun test src/catalog` passes.

No account is needed to use PRSET, and none is needed to contribute beyond GitHub.

Please do not add: a backend, analytics that leave the device, ads of any kind, subscriptions, or
paywalled features. These are product decisions, not open questions.
