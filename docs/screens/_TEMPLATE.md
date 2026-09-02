# <Area> — screen specs

> Written wireframes in the style of `specs/13-maquettes-logger.md`: viewport 390 × 844, 4-pt grid,
> screen margins 16, sizes in pt taken from `src/theme/tokens.ts` (`space`, `radius`, `type`, `touch`).
> Legend: `░` translucent chrome (blur) · `▓` solid surface / primary button · `◉` primary action ·
> `═` hairline · `[ ]` button · `( )` toggle/segment · `…` truncation. Labels are the FRENCH strings
> with their i18n key in parentheses, e.g. `Démarrer (workout.start)`.

## <Screen name> · route `/path` · ticket T-0xx

**Purpose.** One sentence: what the user comes here to do.
**Entry points.** Where it is reached from (tab, button, deep link). **Exit.** How the user leaves (back, ✕, save).

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  ← app bar 56 (translucent) — title (type.title)
   ...ASCII layout, top to bottom, every zone annotated with component + size...
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| Header | ✕ IconButton 44 | — (a11y `common.close`) | router.back() | — |
| Body | Button primary lg 56 | Démarrer une séance vide (workout.startEmpty) | startEmpty() → /logger | disabled while an active workout exists |

**States.** Empty: … (EmptyState title/cta keys). Loading: skeleton … Offline: no change. Error: toast `common.error`.
**Accessibility.** Labels, order, font-scale 1.3 behaviour.
**Spec refs.** `specs/xx.md` §…, board section "…".
