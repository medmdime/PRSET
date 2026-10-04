# M-016 · Exercices tab: A–Z index, best set on the row, exercise sheet

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-012
- **Spec:** `docs/STRONG-PARITY.md` §6, `docs/screens/05-exercises.md`
- **Estimate:** M

## Implementation plan

1. Header: "Nouveau" on the left (custom-exercise editor), title, ⋯ on the right (native menu: show archived).
2. Search field, two filter pills (muscle group, equipment/category), sort button — existing behaviour, this layout.
3. When sorted by name: alphabetical section headers and an A–Z index on the right edge. Dragging the index
   scrolls to the section with a selection haptic. Index letters come from the locale-aware first letter (accents
   folded: "É" → "E"), pure function with tests. Other sorts: no sections, no index.
4. Row: thumbnail, name, primary muscle (through `t()`), and on the right the best set "100 kg (×10)" in the user's
   unit — one batched query in the repository for the whole list, never per row.
5. Row tap → `exercise/[id]` sheet with the native segmented control (`@expo/ui` drop-in, allowed by STACK):
   À propos · Historique · Graphiques · Records. Segment choice is remembered per session, not persisted.
6. Records segment: 1RM, max weight, max volume, records history, and the table reps → best performance →
   predicted (from the chosen 1RM formula, `src/domain`). Add the predicted column if it is missing.
7. Bug seen on the iOS simulator (M-011): the sticky section header ("A") is an opaque black strip over the app
   background — it must be clear (or the system material), like the rest of the screen.
8. The same sheet is used from the session and from the routine preview. Update the screen spec; ids.

## Acceptance criteria

- [ ] Sections + index when sorted by name; the index jumps to the right section (pure mapping tested).
- [ ] Best set shown on rows that have history, from one query (query count stated in Notes).
- [ ] Exercise opens as a sheet with four segments from all three entry points.
- [ ] Records table has the predicted column, values from `src/domain` with tests.
- [ ] List scroll stays smooth with 300+ rows (fixed row height, no layout per frame).
- [ ] FR + EN strings, ids, screen spec updated.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
