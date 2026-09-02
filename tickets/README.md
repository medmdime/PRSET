# Tickets

One Markdown file per unit of work, written so that an agent (or a human) can implement it without
asking questions. The queue and the order are in [`INDEX.md`](INDEX.md). The loop the agent follows is
in the repository root `CLAUDE.md`.

- `_TEMPLATE.md` — the shape of a ticket. Every ticket has: Goal · Context · Implementation plan ·
  Acceptance criteria · Out of scope · Notes.
- Tickets are the **adapted** version of the specs: when a ticket and a spec disagree, the ticket
  wins (it already applies `docs/ARCHITECTURE.md` §7 — no backend, no paywall, no ads,
  Google Drive backup instead of accounts).
- Ids are stable. New tickets get the next free number in their epic (E1 = T-01x/T-02x, E2 = T-03x…).
- Status lives in two places: the ticket's `Status:` line and the INDEX table. Keep both updated.
