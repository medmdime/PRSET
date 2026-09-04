# PRSET — instructions for the coding agent

You are implementing PRSET, a free open-source local-first workout logger (Expo / React Native).
Work **one ticket at a time** from `tickets/`, in the order of `tickets/INDEX.md`.

## Before your first ticket (once per session)

1. Read `docs/ARCHITECTURE.md` (10 min). It overrides `specs/14-architecture.md`.
2. Read `docs/STACK.md` (the libraries and how to use them), `docs/CONVENTIONS.md`, `docs/DESIGN.md` and
   `docs/SCREENS.md` (index of the zone-by-zone screen specs — every screen you build has one).
3. Skim `src/theme/tokens.ts`, `src/db/schema.ts`, `src/domain/*.ts`, `src/components/ui/*`.
4. Read `docs/DESIGN.md` §"Board values (2026-09-03)": when the board and a token disagree, the board wins.
5. Run `bun install && bun run catalog:build && bun run check` — it must be green before you start.

## The loop (repeat until INDEX has no `todo` left)

1. Open `tickets/INDEX.md`. Pick the first ticket whose status is `todo` and whose dependencies are
   all `done`. Set its status to `doing` in both the ticket file and INDEX.
2. Read the ticket fully, then its **screen spec** in `docs/screens/` (layout, every element, label,
   key, behaviour), then the spec sections it lists (`specs/`), then the board sections
   (`design/PRSET-Planche.dc.html`, search the section title) if it names any.
3. Implement exactly the ticket's scope. Do not start the next ticket's work. Do not refactor
   unrelated code. If the ticket is impossible as written, do the possible part, write the blocker
   in the ticket's Notes, set status `blocked`, move on.
4. Run `bun run check`. Fix everything. If you added pure logic, add tests.
5. Tick every acceptance criterion in the ticket (`- [x]`), write 2–5 lines of Notes, set status
   `done` in the ticket and in INDEX.
6. Commit on the current branch: `feat(scope): … (T-0xx)`. Then go to 1.

## Hard rules

- Expo SDK 57 / React Native 0.86 / React 19.2 / Reanimated 4: check `node_modules` for the real
  API before using a function from memory. Use `.get()` / `.set()` on Reanimated shared values.
- No backend, no Supabase, no Clerk, no analytics SDKs. **No ads, ever** — the app is fully free; support is a one-time choice (5 € · 10 € · 20 €) via RevenueCat.
- Libraries: only what `docs/STACK.md` lists. UI = `@rn-primitives/*` for behaviour + `StyleSheet` with
  tokens for looks (React Native Reusables approach). **No NativeWind/Uniwind/Tailwind, no HeroUI, no other chart or component library.** `@expo/ui` is allowed
  only through its drop-in replacements (bottom sheet, menu, date-time picker, segmented control) — never for page layouts.
- Every write to SQLite goes through a repository in `src/db/repo/`. Every formula through
  `src/domain/`. Every string through i18n. Every colour through tokens.
- Every user-facing string already exists in `src/i18n/fr.json` + `en.json` (complete dictionary).
  Search for the key named in the screen spec before adding one; if you must add, add FR and EN
  together (`bun test src/i18n` enforces sync).
- Never delete user data: soft delete only. Never block the UI on network.
- **Never tick an acceptance criterion you have not verified in the code you wrote.** If a criterion
  cannot be met (library limit, missing API, out of time), leave the box unticked, write why in Notes
  and set the status to `blocked`. A `done` ticket with an unbuilt criterion is worse than a
  `blocked` one. Never write "manually tested on device" unless a human did it.
- **Never add a dependency** without adding it to `docs/STACK.md` in the same commit. Never replace a
  kit component with a library.
- **i18n:** use only keys that exist in `src/i18n/fr.json`; never pass `defaultValue`; never render an
  enum value (muscle, equipment, set type, period) without its `t()` label. `bun test src/i18n` checks it.
- **Lint warnings are errors** (`--max-warnings 0`). No hex literal outside `tokens.ts`, no unused
  import, no `require()`.
- **Placeholders are not implementations.** A chart is drawn by the chart library, a drag is a gesture,
  an anatomical silhouette is a drawing. If you ship a stand-in, say so in Notes and leave the box unticked.
- Keep screens thin. When a route grows past ~150 lines, extract components/hooks.
- When a spec and `docs/ARCHITECTURE.md` §7 disagree, ARCHITECTURE wins. When a ticket and a
  spec disagree, the ticket wins (it is the adapted version).

## Verifying UI

You cannot see the simulator. Verify by: `bun run typecheck`, `bun run lint`, rendering logic in
tests where possible, and reading your JSX against the board anatomy in `docs/DESIGN.md`. Prefer
simple, correct layouts over ambitious ones you cannot check. Put a `// TODO(visual):` note in the
ticket Notes for anything that needs a human eye.
