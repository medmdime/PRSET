# Runbook — how to execute one ticket when the orchestrator hands it to you

You are the implementer. A separate tester (the orchestrator) reads your diff, reruns the checks
and the ticket's verification commands, and sends the ticket back if anything is missing. Nothing
you write in Notes replaces a check the tester can run.

## Procedure for one ticket

1. `cd /Users/elmdimegh/Documents/PRSET`. Work on branch `main`. Never push.
2. Read `CLAUDE.md` (hard rules), `docs/CONVENTIONS.md`, then the ticket file named in the task.
   Read every file the ticket's "Context you need" lists before writing code.
3. Set the ticket status to `doing` in the ticket file and in `tickets/INDEX.md`.
4. Implement the ticket's plan in order. Scope fence: only what the ticket says. If you notice a
   problem outside the ticket, write one line about it in Notes and leave it.
5. Run `bun run check`. It must end with `0 problems` from eslint and `0 fail` from bun test.
   Fix and rerun until it does. Never disable a rule, never delete a failing test.
6. Run every command in the ticket's "Acceptance criteria" and compare with the expected result.
   Tick `- [x]` only the criteria whose command you ran and whose result matched. Leave the others
   unticked and write why in Notes. A criterion marked "(human)" stays unticked; add a
   `// TODO(visual):` line in Notes describing what the human should look at.
7. Write 2–5 lines of Notes: what you decided, what is left, which criteria stay unticked and why.
8. Set the status to `done` (all non-human criteria ticked) or `blocked` (something could not be
   done — say what) in the ticket file and in `tickets/INDEX.md`.
9. Commit everything: `git add -A && git commit -m "<type>(<scope>): <summary> (<ticket id>)"`.
   Types: `fix`, `feat`, `chore`, `refactor`, `test`, `docs`. One commit per ticket.

## Your final reply (the orchestrator parses it)

Plain text, under 250 words, in this order:

- `CHECK:` the last line of `bun run lint` and the summary line of `bun test`.
- `COMMIT:` the short hash.
- `TICKED:` the list of criteria you ticked (first words of each).
- `UNTICKED:` each unticked criterion with a one-line reason.
- `NOTES:` anything the tester should look at.

## Rules that override everything

- No `defaultValue` in `t()`. Only keys that exist in `src/i18n/fr.json` (add FR and EN together).
- No colour literal outside `src/theme/tokens.ts`. No `require()`. No unused import.
- No new dependency. No library outside `docs/STACK.md`.
- Never tick a criterion you did not verify. Never write "tested on device".
- Every SQLite write through `src/db/repo/`. Every formula through `src/domain/`.
- Reanimated shared values: `.get()` / `.set()`.
- When the board table in `docs/DESIGN.md` and a token disagree, the board wins.
